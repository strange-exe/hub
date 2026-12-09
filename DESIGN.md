---
name: abhinesh.codes
description: The front door of one person's domain, set as a two-ink print poster whose headline is the address.
colors:
  ink: "#111112"
  surface: "#1c1b1a"
  paper: "#f4f2ee"
  paper-dim: "#d9d5cf"
  muted: "#a7a39c"
  rule: "#34322f"
  rule-strong: "#6a665f"
  signal-orange: "#ff5a1f"
  signal-orange-light: "#ff7b4a"
typography:
  display:
    fontFamily: "Geist, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "min(184px, calc((100vw - 2 * clamp(20px, 4.4vw, 64px)) / 7.4), 20svh)"
    fontWeight: 800
    lineHeight: 1.02
    letterSpacing: "-0.04em"
  lead:
    fontFamily: "Geist, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(1.25rem, 2vw, 1.625rem)"
    fontWeight: 300
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Geist, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 600
    lineHeight: 1.2
  body:
    fontFamily: "Geist, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.5
  credit:
    fontFamily: "Geist, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.25
  row-sentence:
    fontFamily: "Geist, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.45
  small:
    fontFamily: "Geist, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.25
  label:
    fontFamily: "Geist, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
    lineHeight: 1.2
  cta-host:
    fontFamily: "JetBrains Mono, ui-monospace, Menlo, Consolas, monospace"
    fontSize: "0.92em"
    fontWeight: 700
    letterSpacing: "-0.02em"
  mono-label:
    fontFamily: "JetBrains Mono, ui-monospace, Menlo, Consolas, monospace"
    fontSize: "0.875rem"
    fontWeight: 400
rounded:
  none: "0px"
spacing:
  page-margin: "clamp(20px, 4.4vw, 64px)"
  gutter: "clamp(16px, 2vw, 28px)"
  xs: "8px"
  sm: "12px"
  md: "18px"
  lg: "24px"
  stage-gap: "clamp(24px, 4vh, 48px)"
components:
  button-primary:
    backgroundColor: "{colors.signal-orange}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 18px 0 22px"
    height: "56px"
  button-primary-hover:
    backgroundColor: "{colors.signal-orange-light}"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.paper}"
    typography: "{typography.small}"
    rounded: "{rounded.none}"
    padding: "0 14px"
    height: "44px"
  button-outline-hover:
    backgroundColor: "{colors.surface}"
  site-row:
    textColor: "{colors.paper-dim}"
    typography: "{typography.title}"
    padding: "20px 8px 20px 0"
    height: "68px"
  site-row-selected:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.paper}"
  skip-link:
    backgroundColor: "{colors.signal-orange}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "10px 16px"
---

# Design System: abhinesh.codes

## Overview

**Creative North Star: "The Kinetic Address"**

A two-ink print poster. The paper is ink black, there is one spot ink (Signal Orange), and the headline is the address itself: `portfolio.` sits in an orange selection band that bleeds off the left edge of the page, and `abhinesh.codes` sits under it in paper white, set in Geist 800 as large as the viewport allows. Pointing at or focusing a site in the index re-sets the subdomain letter by letter, as if the address bar were being edited, while the apex line never moves. The owner picked this direction ("2 Kinetic") on 2026-12-10 from three rendered options; it replaced the Klein Cobalt world.

Below the headline the page splits on a 12-column grid: the brief on the left (the owner's name and one lead line on top, the selected site's sentence and the one orange action at the foot, both hanging from a hairline) and the index on the right (four rows, one selected, marked by an orange printer's square). Nothing changes on its own. The page rests on Portfolio, and returns there when the visitor leaves the brief and the index.

The family still reads as one person: Geist and JetBrains Mono, the stroked AG monogram and the animated tab icon are the ones the portfolio and links site use.

**Key Characteristics:**
- The address is the headline: Geist 800 display, one line on desktop, the subdomain in an orange band that bleeds off the left edge.
- Two inks: warm black paper and Signal Orange, with warm greys between them. No gradients, no shadows, no rounded corners.
- One orange action, the "Open <host>" button, whose label always names the destination.
- Input-driven motion only: letter roll on hover or focus, springs for the band and the marker, a once-only CSS entrance that never hides a link.

## Colors

Every colour is a token in the `:root` block of `public/assets/hub.css`; no raw colour appears outside it (a unit test enforces this). `theme-color` is #111112 on both pages.

### Primary
- **Signal Orange** (#ff5a1f, `--spot`): the one spot ink. The selection band behind the subdomain, the index marker square, the selected row's arrow, the Open button fill, the skip link, `::selection` and every focus ring.
- **Signal Orange Light** (#ff7b4a, `--spot-hover`): the Open button's hover fill only.

### Neutral
- **Ink** (#111112, `--ink` and `--on-spot`): the page ground, `theme-color`, and the text on orange.
- **Surface** (#1c1b1a, `--surface`): the selected index row, and hovered or pressed outline buttons. One notch up from Ink; never a card.
- **Paper** (#f4f2ee, `--paper`): the apex line, primary text, the AG mark, selected site names.
- **Paper Dim** (#d9d5cf, `--paper-dim`): site names at rest.
- **Muted** (#a7a39c, `--muted`): the role line, hosts, sentences, resting arrows.
- **Rule** (#34322f, `--rule`): decorative hairlines only; never the only carrier of meaning.
- **Rule Strong** (#6a665f, `--rule-strong`): outline button borders and the scrollbar thumb.

### Contrast (WCAG 2.2, computed by `.claude/verify/kinetic/contrast.mjs`)

| Foreground | Background | Used for | Ratio | Needs |
|---|---|---|---|---|
| Paper #f4f2ee | Ink #111112 | body and display text | 16.88:1 | 4.5:1 |
| Paper #f4f2ee | Surface #1c1b1a | selected site name, hovered button text | 15.38:1 | 4.5:1 |
| Paper Dim #d9d5cf | Ink #111112 | site names at rest | 12.91:1 | 4.5:1 |
| Muted #a7a39c | Ink #111112 | role, hosts, sentences | 7.51:1 | 4.5:1 |
| Muted #a7a39c | Surface #1c1b1a | host and sentence on the selected row | 6.85:1 | 4.5:1 |
| Ink #111112 | Signal Orange #ff5a1f | text on orange: band, Open, skip link, selection | 6.05:1 | 4.5:1 |
| Ink #111112 | Signal Orange Light #ff7b4a | Open text on hover | 7.35:1 | 4.5:1 |
| Signal Orange #ff5a1f | Ink #111112 | band edge, marker, focus ring (non-text) | 6.05:1 | 3:1 |
| Signal Orange #ff5a1f | Surface #1c1b1a | arrow and focus ring on the selected row | 5.52:1 | 3:1 |
| Rule Strong #6a665f | Ink #111112 | button borders (non-text) | 3.31:1 | 3:1 |

Every pair passes AA, so the approved orange is unchanged from the comp.

### Named Rules
**The One Spot Ink Rule.** Signal Orange marks only what is selected, focused, or the one action. Nothing decorative gets it, and no second accent exists.

**The Warm Grey Rule.** Every neutral between Ink and Paper is a warm grey (OKLCH hue about 70-85, chroma under 0.015). A cool or blue grey breaks the print.

## Typography

**Display and body:** Geist (variable, 100-900), self-hosted latin subset.
**Addresses:** JetBrains Mono (variable, 100-800), self-hosted and subset to printable ASCII (11,956 bytes, from 40,480).

**Character:** a poster headline in a heavy grotesque, quiet light prose under it, and monospace only where the text is literally an address.

### Hierarchy
- **Display** (Geist 800, `--d`, line-height 1.02, -0.04em, no wrap): the subdomain band and the apex, one shared size so they read as one hostname. `--d` is `min(184px, (100vw - 2 * margin) / 7.4, 20svh)`; under 600px it is `min((100vw - 2 * margin) / 4.7, 16svh)` and the apex breaks before `.codes`. The 404 path uses half the size (0.6 on phones) and may wrap anywhere.
- **Lead** (Geist 300, clamp 1.25-1.625rem, line-height 1.3, `text-wrap: balance`): "I'm Abhinesh Gangwar." on its own line at weight 500, then the lead sentence. On the 404 the lead is the `h1`.
- **Title** (Geist 600, 1.375rem desktop / 1.25rem phone): site names in the index.
- **Body** (Geist 400, 1.0625rem / 1.5): the selected site's sentence in the brief, the 404 note.
- **Credit** (Geist 600, 1rem): the owner's name in the header.
- **Row sentence** (Geist 400, 0.9375rem / 1.45): each site's sentence inside its index row on phones.
- **Small** (Geist 500, 0.875rem): the role line, the Pause button.
- **Label** (Geist 600, 1.0625rem): "Open" on the action, followed by **CTA Host** (JetBrains Mono 700 at 0.92em, -0.02em).
- **Mono Label** (JetBrains Mono 400, 0.875rem desktop / 0.8125rem phone): hosts in the index and the GitHub button.

### Named Rules
**The Mono Means Address Rule.** JetBrains Mono appears only on hostnames and URLs. The headline is Geist even though it is an address, because it is the poster's display line.

**The One Line Address Rule.** On desktop the apex never wraps; its size is computed from the viewport, not picked from a scale.

## Layout

A full-height poster (`min-height: 100svh`) with a page margin of `clamp(20px, 4.4vw, 64px)`: the header (mark, name and role left; Pause and GitHub right), then the stage. The stage centres the lockup in the free space and puts the lower band at the foot. From 960px the lower band is a 12-column grid with a `clamp(16px, 2vw, 28px)` gutter: the brief spans columns 1-5, the index 7-12, both hanging from a 1px Rule hairline. Below 960px they stack: lead, Open button, then the index with each site's sentence shown in its row. The brief's four sentences share one grid cell, so the Open button never moves when the selection changes.

Breakpoints: 960px (two columns), 640px (role line and button nouns become screen-reader text), 600px (apex breaks before `.codes`), 380px (Pause becomes icon-only; below it the worded button left the name less than the 16px header gap, 0px at 360px). No horizontal scroll at 320px. Targets are at least 44px; the Open button is 56px tall, index rows 56px (68px on desktop).

## Elevation & Depth

Flat print. No shadows, glows, gradients or blur. Hierarchy is scale (the address dwarfs everything), weight and the one ink. The selected row's Surface fill is the only tonal step.

## Shapes

Square. Every corner is 0: the band, the Open button, outline buttons, the marker square, the skip link. The AG mark is a stroked outline (7 units, square caps, mitre joins). Icons are inline SVG: the arrow is Lucide's arrow-up-right with its corner one unit shorter (ISC, derived from Feather, MIT), the pause and play glyphs are drawn for this site, and the GitHub mark is from Simple Icons (CC0); notices in `public/assets/ICONS-LICENSE.txt`.

## Motion

Owner's brief: entrances ease out, exits ease in, interface springs with a slight overshoot, nothing at constant speed.

| Token | Value | Used for |
|---|---|---|
| `--ease-out` | cubic-bezier(0.16, 1, 0.3, 1) | entrances: letters rising, sentence and host arriving, hairlines drawing, hover colour |
| `--ease-in` | cubic-bezier(0.7, 0, 0.84, 0) | exits: letters leaving, the old sentence |
| `--ease-spring` | cubic-bezier(0.34, 1.32, 0.64, 1) | interface: the band's width (640ms), the marker (520ms), arrow nudges (420ms) |

- **Entrance (CSS, once):** a paper-coloured copy of `portfolio.` is readable from the first frame; the orange band "selects" across it left to right (1000ms, 250ms delay), then the copy is hidden at 1.25s. Index hairlines draw in from 500ms, 80ms apart. The AG mark draws once (1100ms), only when the animation clock is running. Links are never hidden or delayed.
- **Swap (Web Animations, on input only):** old letters exit up through per-letter masks (220ms, 14ms stagger, ease-in); new letters rise (540ms, 80ms + 26ms stagger, ease-out); the band springs to the new word's width; the marker springs to the row. The Open button's text and link change at once; the host then slides up 0.35em into place (360ms) without fading, so the label always reads "Open <host>". An interrupted swap starts from what is on screen (computed transform, never a style-attribute write); a letter that had not risen into view yet stays under its mask instead of sweeping up through the band. The Open button keeps the box of its widest host (measured by `hub.js`), so its edge and arrow never move on a swap. The old sentence is gone before the new one rises (a 140ms gap near zero opacity): two different sentences crossfading in one cell would be unreadable.
- **Rest:** pointer leaving the brief and index, or focus leaving them, returns the page to Portfolio (or to the focused site). There are no timers in `hub.js`.
- **Reduced motion:** no entrance, no roll, no springs, no hover transitions; swaps are instant. Pause does the same, and pressing it ends anything already moving (the entrance, a swap) at its end state.
- **Pause:** the only loop is the 7s animated tab icon (`public/assets/tab-icon.js`, shared with the other sites). The Pause button appears only while that loop exists, sets `html[data-motion="paused"]` and `aria-pressed`, and stops it with the icon fully drawn. Hidden under reduced motion and without JS.

## Components

### Buttons
- **Open (primary):** Signal Orange fill, Ink text, square, 56px tall, padding 0 18px 0 22px. "Open " in Geist 600 then the host in JetBrains Mono 700, then a 22px arrow that nudges up-right on hover (spring). Hover fill Signal Orange Light. Its accessible name comes from its text, so it always names the destination. The 404 uses the same button as "Try the same path on portfolio.abhinesh.codes" with the requested path appended to the link; its h1 names the path as text, because the lockup that shows it is decorative, and the band breaks the path between segments.
- **Outline (Pause, GitHub):** transparent, 1px Rule Strong border, Paper text, 44px tall, square. Hover and pressed: Paper border, Surface fill. GitHub shows `github.com/strange-exe` in mono beside the mark (the text becomes screen-reader text under 640px, so the name never changes). Pause shows a pause glyph, or a play glyph when pressed.
- **Focus:** 2px Signal Orange outline, 3px offset (-2px inset on index rows).

### The index
Four rows in the owner's order (Portfolio, Links, Lumiback, ExecFlow), each a whole-row link: name (Title), host (Mono Label), sentence (visible on phones, screen-reader text on desktop) and an arrow. The selected row gets the Surface fill, a Paper name and an orange arrow; the 14px orange marker square springs beside it. Without JS the selected row draws its own square. Arrow keys, Home and End move focus through the rows. The 404 lists Home plus the four sites.

### The address lockup (signature)
`<p class="slot" aria-hidden="true">` holds the band and the letters; the `h1` holds the apex with screen-reader text "Abhinesh Gangwar's sites, all on abhinesh.codes". The band is drawn at the widest word's width and scaled on X, so width changes can spring. The 404 lockup is the apex then the requested path in the band.

## Do's and Don'ts

### Do:
- **Do** keep Signal Orange (#ff5a1f) for what is selected, focused, or the one action.
- **Do** keep every corner square and every surface flat.
- **Do** let only visitor input change the headline and the Open button, and return to Portfolio when the visitor leaves.
- **Do** change the Open button's text and link together, before any animation.
- **Do** give every animation a reduced-motion state, and keep the page four working links without JavaScript.
- **Do** reserve space for content that swaps, so the action never moves.

### Don't:
- **Don't** add a timer, tour or carousel that changes the selection.
- **Don't** fade the Open button's text to nothing or shorten it to "Open".
- **Don't** add cards, rounded corners, shadows, gradients, glows or a second accent.
- **Don't** use constant-speed easing, or let any motion hide or delay a link.
- **Don't** write animation state through the style attribute (`commitStyles`): the strict CSP refuses it in WebKit.
- **Don't** change a shared font, the AG mark or the tab icon here without changing them on the portfolio and links site too.
