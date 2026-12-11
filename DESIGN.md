---
name: abhinesh.codes
description: Abhinesh Gangwar's landing page, set like a short film ("Chapters") - a lit close-up of the portfolio behind a giant name, then one chapter per project.
colors:
  ink: "#0a0a0a"
  ink-2: "#151513"
  bezel: "#1b1a18"
  line: "#2b2a28"
  paper: "#f2f0eb"
  paper-2: "#d6d3cc"
  muted: "#a9a59e"
  accent: "#ff5a1f"
  accent-hi: "#ff7b4a"
  on-accent: "#0a0a0a"
typography:
  name:
    fontFamily: "Geist, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(64px, 11.9vw, 230px)"
    fontWeight: 400
    lineHeight: 0.84
    letterSpacing: "-0.05em"
  name-serif:
    fontFamily: "Instrument Serif (italic), Georgia, serif"
    fontSize: "1.1em"
    fontWeight: 400
    letterSpacing: "-0.012em"
  statement:
    fontFamily: "Geist, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(30px, 4.4vw, 64px)"
    fontWeight: 400
    lineHeight: 1.08
    letterSpacing: "-0.035em"
  chapter-title:
    fontFamily: "Geist, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(48px, 6.4vw, 104px)"
    fontWeight: 500
    lineHeight: 0.95
    letterSpacing: "-0.04em"
  chapter-numeral:
    fontFamily: "Geist, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(64px, 11.4vw, 180px)"
    fontWeight: 400
    lineHeight: 0.8
  intro:
    fontFamily: "Geist, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(21px, 2vw, 28px)"
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Geist, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.5
  cta:
    fontFamily: "Geist, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "16px"
    fontWeight: 500
    lineHeight: 1.2
  micro:
    fontFamily: "Geist, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.35
rounded:
  control: "2px"
  screen: "22px"
spacing:
  page-margin: "clamp(20px, 4.4vw, 64px)"
  gutter: "clamp(16px, 2vw, 28px)"
  s1: "8px"
  s2: "12px"
  s3: "16px"
  s4: "24px"
  s5: "32px"
  s6: "48px"
  s7: "64px"
  chapter-gap: "clamp(140px, 22vh, 260px)"
components:
  cta:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.cta}"
    rounded: "{rounded.control}"
    padding: "0 18px 0 22px"
    height: "52px"
  cta-hover:
    backgroundColor: "{colors.accent-hi}"
  micro-link:
    textColor: "{colors.paper}"
    typography: "{typography.micro}"
    padding: "0 8px"
    height: "32px"
  tour-skip:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.micro}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "44px"
---

# Design System: abhinesh.codes

## Overview

**Creative North Star: "Chapters"**

The bare domain is a short film about one person. It opens on a lit close-up of the portfolio's terminal card on a
screen in a dark set, with his name set giant across the bottom of the frame (Geist upright, then Instrument Serif
italic). The orange "Open the portfolio" button is the loudest thing on the page. Below the hero, one statement lights
word by word as it scrolls up, then four chapters follow in the owner's order: Portfolio, Revlens AI, Lumiback and
ExecFlow. Each chapter is told through one real detail of that site. The close repeats the domain as a mark.

The owner picked this direction (v7 B) on 2026-12-11, replacing the Kinetic design, and asked for an opening tour:
"make it scroll automatically on start of visit with optional skip button and then revert back to top". The page is
about Abhinesh and his work, never about how many sites or subdomains there are (see PRODUCT.md).

**Key Characteristics:**
- One authored moment, the power-on: ink fades away, a sheen crosses the screen, the screen settles and the name
  rises. After that, motion follows the scroll.
- One accent (#ff5a1f) on warm black. The orange CTA leads; everything else is paper, warm greys and imagery.
- Real captures only: every image is a graded crop of a project's own public screen (`public/img/`).
- Once per browser session, the opening tour glides through the page and back to the top (`public/assets/tour.js`).
- Complete without JavaScript: every link works, the statement is plain text, and nothing moves.

## Colors

Every colour is a token in the `:root` block of `public/assets/chapters.css`; `theme-color` is #0a0a0a on both pages.

- **Ink** (#0a0a0a, `--ink`): the ground, the Skip control's fill, and text on the accent (`--on-accent`).
- **Ink 2** (#151513, `--ink-2`): the empty ground of a chapter frame before its image loads.
- **Bezel** (#1b1a18, `--bezel`): the hero screen's frame.
- **Line** (#2b2a28, `--line`): hairlines (the close's rule, the "Also" separator). Decorative only.
- **Paper** (#f2f0eb, `--paper`): the name, headings, the statement, micro labels.
- **Paper 2** (#d6d3cc, `--paper-2`): chapter descriptions.
- **Muted** (#a9a59e, `--muted`): the "Also" label, the cue, the numerals, the footer note.
- **Accent** (#ff5a1f, `--accent`): the CTA fill, focus rings, `::selection`, the tour's progress hairline.
- **Accent Hi** (#ff7b4a, `--accent-hi`): hover and focus colour of links and the Skip label; the CTA's hover fill.

### Contrast (WCAG 2.2 AA)

Solid pairs, from v7 B's `verify/contrast.log`:

| Pair | Use | Ratio | Needs |
|---|---|---|---|
| paper on ink | headings, statement, micro labels, Skip label | 17.38:1 | 4.5:1 |
| paper-2 on ink | chapter descriptions | 13.24:1 | 4.5:1 |
| muted on ink | Also label, cue, footer note | 8.07:1 | 4.5:1 |
| accent-hi on ink | hover and focus links, Skip hover | 7.72:1 | 4.5:1 |
| on-accent on accent | CTA label | 6.35:1 | 4.5:1 |
| on-accent on accent-hi | CTA hover | 7.72:1 | 4.5:1 |
| accent on ink / ink-2 | focus rings, progress hairline (non-text) | 6.35:1 / 5.86:1 | 3:1 |

Text over imagery is measured against the brightest pixel behind it with the text hidden (ship-b `check.cjs`, five
widths): lowest 8.07:1 for small text and 6.75:1 for large text. Scrim bands in `.set-light` sit only where text does.

### Named Rules
**The One Accent Rule.** #ff5a1f marks the one action, focus, selection and the tour's progress. Nothing decorative
gets it, and there is no second accent.

**The Real Capture Rule.** Imagery is the projects' own public screens, graded together (warm whites, light falloff,
fine grain). No stock, no mock data, and no screen that shows the owner's name behind the giant name.

## Typography

**Sans:** Geist (variable, 100-900), latin subset, self-hosted (`public/fonts/`, OFL).
**Serif:** Instrument Serif Italic, latin subset, self-hosted (OFL). It appears in three places only: "Gangwar",
"AI tools" and ".codes". A size-adjusted Georgia fallback keeps the name from moving when the font swaps.

### Hierarchy
- **Name** (Geist 400, `clamp(64px, 11.9vw, 230px)`, line-height 0.84, -0.05em): one line edge to edge from 760px;
  two lines (22.6vw) on phones, the serif line set right.
- **Chapter title** (Geist 500, `clamp(48px, 6.4vw, 104px)`); chapter 01's title is larger (`clamp(56px, 11vw, 190px)`)
  and cut across the foot of its full-bleed band.
- **Numerals** (Geist 400, `clamp(64px, 11.4vw, 180px)`, muted): a measured step below the titles.
- **Statement** (Geist 400, `clamp(30px, 4.4vw, 64px)`, line-height 1.08, balanced).
- **Intro** (Geist 400, `clamp(21px, 2vw, 28px)`), **body** (17px / 1.5), **CTA** (16px 500, host 13px 400),
  **micro** (13px 500) for the bar, the foot, the "Also" row and the Skip control.

## Layout

The hero fills the first view (`min-height: 100svh`) on a five-row grid: the bar (abhinesh.codes, the Dehradun clock),
the intro and CTA hanging from the left margin over the dark side of the set, open space for the lit screen, the
name, and the foot (degree line, the "Also" row: Revlens AI, Lumiback, ExecFlow, then Resume after a hairline, and the
"Projects below" cue). The page margin is `clamp(20px, 4.4vw, 64px)`, the gutter `clamp(16px, 2vw, 28px)`.

Chapters sit on a 12-column grid with `clamp(140px, 22vh, 260px)` between them. Chapter 01 (Portfolio) is a full-bleed
band; 02 to 04 zigzag a boxed frame against their text. Under 760px everything is one column. No horizontal scroll at
320px; targets are at least 24px (micro links 32px, the CTA 52px, the Skip control 44px).

## Elevation & Depth

Depth lives in the hero set only: a perspective screen (rotateX/rotateY) with a back plate, a radial mask that keeps
the plate sharp where the key light falls, and a warm light pool. Chapter frames are flat with a 1px inner hairline
and a fine grain. No drop shadows or glows on interface elements.

## Shapes

Controls have a 2px radius (the CTA, the Skip control); the hero screen 22px, its glass 11px. Icons are Lucide's
arrow-up-right and arrow-down, drawn inline and `aria-hidden` (ISC; notice in `public/assets/ICONS-LICENSE.txt`).

## Motion

Owner's brief: entrances ease out, exits ease in, interface springs with a slight overshoot, nothing linear.

| Token | Value | Used for |
|---|---|---|
| `--ease-out` | cubic-bezier(0.16, 1, 0.3, 1) | entrances: power-on, settle, the name rising, chapter reveals, the Skip control arriving and moving |
| `--ease-in` | cubic-bezier(0.7, 0, 0.84, 0) | exits: arrows easing back, the Skip control leaving |
| `--spring` | cubic-bezier(0.34, 1.56, 0.64, 1) | interface: arrows nudging out on hover and focus |

- **Entrance (CSS, once):** ink fades away (1300ms), a sheen crosses the glass (1700ms), the screen settles (1800ms),
  the name rises (1000ms, 180/300ms delays). Links are never hidden or delayed. `chapters.js` sets
  `html[data-entrance="done"]` when every entrance animation has finished.
- **Scroll (`chapters.js`):** each chapter reveals once (clip-path inset and an image scale, ease-out); the statement
  lights word by word between 92% and 58% of the view; light parallax on the hero set and the chapter images. Work
  happens only on scroll and resize; at rest there are no frames and no running animations.
- **The opening tour (`tour.js`):** see below.
- **Reduced motion:** no entrance, no reveals, no parallax, the statement is not split, anchors jump, and the tour
  never runs (it stops in place if reduced motion turns on mid-tour).

### The opening tour
- Runs once per browser session (`sessionStorage`; once per page load if storage throws), only when the visit starts
  at scrollY 0 with no #hash and no history restore, about a second after the entrance settles. Never with reduced
  motion, never without JS.
- `requestAnimationFrame` + `window.scrollTo`, sine in-out per glide, so the scroll reveals and parallax run as they do
  for a visitor's own scroll: one glide to the statement while its words light (hold 0.8s), a glide to each chapter
  (hold 1.2s), then one glide home. About 17s in all. Stops are measured from live positions, so late images, a resize
  or a rotation move the targets.
- The **Skip control** ("Skip tour"; below 1100px "Skip", with "tour" visually hidden but in the name) exists only while
  the tour runs: first in the tab order, 44px tall, ink fill with a paper label, a hairline border and the accent
  progress hairline. It sits at the right edge in the nearest free slot: `tour.js` places it, and nudges each hold,
  so it never covers the name, the CTA, a link or a line of text, on any view size.
- Skip (click, Enter, Space) and Esc glide home quickly (cubic in-out, 0.55-1s) and end `skipped`. Any other input
  (wheel, touch, a press, a key, Shift+Tab or a Tab that does not land on Skip, a link getting focus, leaving the page)
  ends it `cancelled`, where the visitor is. Hidden tabs pause it. WCAG 2.2.2 is met by Skip and Esc.
- Focus is never taken on start and never left on the removed control: after `done`/`skipped` it rests on the hero,
  after `cancelled`/`off` on the section in view (`tabindex=-1`, `preventScroll`), so the next Tab continues there.
- State for tests: `html[data-tour]` (`pending`, `running`, `skipping`, `done`, `skipped`, `cancelled`, `off`) and
  `html[data-tour-hold]`.

## Components

- **CTA ("Open the portfolio"):** accent fill, ink text, 2px radius, 52px tall; the label, then the host after a
  hairline, then an arrow that springs up-right on hover and focus. Focus ring 2px paper, 4px offset. On phones the
  host wraps under the label. The 404 page uses the same button for "Try the same path on portfolio.abhinesh.codes".
- **Micro links (the "Also" row, Resume, the close):** 13px, underlined at 40% paper, 32px tall; hover and focus turn
  accent-hi.
- **Chapters:** a whole-chapter link (the title link's `::after` covers the chapter), numeral, frame, title, one
  sentence and "Open <host>". Hover and focus brighten the image and nudge the arrow.
- **Focus:** `:focus-visible` is a 2px accent outline, 3px offset; the chapter link draws it around the whole chapter.
- **404 page:** the same bar, a giant path (decorative), an h1 naming the path as text, the orange CTA to the same path
  on the portfolio, page links (Home, Portfolio, Revlens AI, Lumiback, ExecFlow, Resume) and the close mark.

## Do's and Don'ts

### Do:
- **Do** keep the portfolio first and the orange CTA the loudest element in the first view.
- **Do** keep every link working and the page complete without JavaScript and with reduced motion.
- **Do** keep the tour stoppable at any moment (Skip, Esc, any input) and out of the visitor's way.
- **Do** write animation state through CSS custom properties (`style.setProperty`) and data attributes; the CSP
  refuses inline styles.
- **Do** use real, graded captures of the projects' own screens, with AVIF and WebP and explicit dimensions.

### Don't:
- **Don't** add copy that counts sites or frames the page as a domain (PRODUCT.md, owner, 2026-12-11).
- **Don't** add a second accent, glows, or a loop that runs at rest.
- **Don't** use linear easing, or let motion hide or delay a link.
- **Don't** let the tour take focus, announce itself, or run again in the same session.
- **Don't** show the owner's name inside the hero plate (it doubles behind the giant name).
