# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Delegated: plain static HTML/CSS with a small amount of vanilla JS for motion, no build step and no framework.
Reason: one page with four links. The portfolio already uses this approach, and the smallest payload loads fastest.
Deployed as Cloudflare Workers static assets (wrangler.jsonc, `_headers`, `_redirects`).

## Users

People who type or click the bare domain abhinesh.codes. Mostly recruiters, who need the portfolio and resume,
and developers or users, who want a specific project. They arrive from a resume, a GitHub profile, a social bio or
an old link, and want to reach the right site in a few seconds.

## Product Purpose

The front door of abhinesh.codes. It sends each visitor to one of five sites on subdomains: Portfolio
(portfolio.abhinesh.codes), PrepGap (prepgap.abhinesh.codes), Revlens AI (revlens.abhinesh.codes), Lumiback
(lumiback.abhinesh.codes) and ExecFlow (execflow.abhinesh.codes). It also 301-redirects every URL the portfolio used to serve at the apex, so old links keep
working. Success: a visitor picks a site at once, and no old link breaks.

## Positioning

It is the root of one person's own domain: every site it lists is something Abhinesh built and runs.

## Capabilities and Constraints

- The Portfolio is the hero's main button; the chapters below are, in order: PrepGap, Revlens AI, Lumiback, ExecFlow
  (owner's 2026-12-06 order, with Revlens AI in the slot Links held, 2026-12-11, and PrepGap in the Portfolio's
  chapter, 2026-12-26), plus a Resume link.
- Every old apex path redirects (301) to the same path on portfolio.abhinesh.codes. The map is in `_redirects`.
- Strict CSP: no inline script or style without a hash; `object-src 'none'; base-uri 'self'; frame-ancestors 'self'`.
- No analytics or third-party requests unless the owner adds them.

## Brand Commitments

- Owner: Abhinesh Gangwar. Mark: the AG monogram (portfolio icon.svg; the links site draws it on a 7 s loop).
- It must read as the same person as the portfolio (dark, Inter + JetBrains Mono) and the links site (Geist, AG loop).
- Owner asked for "a modern animated design" (2026-12-06) after rejecting three static options.
- 2026-12-10: owner asked for "a nice landing page for abhinesh.codes, must be niche and a professional designer
  alongwith animator built". Three rendered directions (.claude/design/v2/compare.png: Signal, Kinetic, The road up);
  owner picked "2 Kinetic", which replaces the Klein Cobalt world.
- 2026-12-10: Kinetic shipped (e32c700). Right after, owner: "design me a niche landing page using /impeccable",
  then chose "Redo abhinesh.codes again" (replace Kinetic with a different, more niche direction). Kinetic stays live
  until a new pick is built, checked and approved for deploy. Options: .claude/design/v3/.
- 2026-12-10: owner on the v3 board (Zone file, Lab notebook, Transit map): "design something else, much bolder run
  /impeccable". No v3 option picked. Bolder options: .claude/design/v4/.
- 2026-12-10: owner on the v4 board (Field, Poster wall, The Block): "I like Field more but i need something cool
  and modern as if it was built by a profressional web designer". Field is the direction; the v4 comp is not yet at
  the bar. Elevated Field comps: .claude/design/v5/. Kinetic stays live until the owner approves a build and deploy.
- 2026-12-10: owner on comp C (.claude/design/v5/c-merged-board.png): "i need a profressional design look don't stick
  to just one design, scrap the internet find me pinterest designs which look awesome". Not locked to Field: gather
  a wide set of professional references first (.claude/design/refs/), then new directions from the owner's picks.
- 2026-12-11: owner, after browsing the studio (127.0.0.1:4190/studio/): "i liked reference 32" = Artiom Yakushev,
  art-yakushev.com (Awwwards SOTD 27 Dec 2025), family "Cinematic, image-led". Borrow its traits, never its identity.
  Directions in that family: .claude/design/v6/.
- 2026-12-11: owner on the v6 studio: "i liked B and A as well, can we skip links dite and go with anyother page you
  feel is much better, also get rid of the 4 sites 1 domain thing, its bad". Links is dropped from the hub; Revlens AI
  (revlens.abhinesh.codes, featured in projects.json, an AI product that fits the AI & ML degree) takes its slot. No
  "four sites / one domain" copy anywhere. Since Links was the resume-first page, the resume moves to a direct link
  (portfolio.abhinesh.codes/resume.html). Revised A and B plus an A+B merge: .claude/design/v7/.
- 2026-12-11: owner picked v7 B Chapters: "go with B but make it scroll automatically on start of visit with optional
  skip button and then revert back to top". B (.claude/design/v7/b-chapters/) replaces Kinetic in public/. Parent's
  tour rules: once per browser session, only when the visit starts at the top with no #hash; never with reduced
  motion or without JS; eased glide with short holds on the statement and each chapter, then back to the top; a
  visible Skip button (and Esc) stops it and returns to the top; any scroll, touch, key or click by the visitor hands
  control back where they are; links stay clickable throughout; pauses while the tab is hidden. Deploy needs a
  separate yes.
- 2026-12-11: Chapters + tour deployed (07db067) on the owner's "deploy it". Then the owner: "can the title screen or
  background image be animated or styled better way? make it like an intro or launch reel styled". Three rendered
  intro directions in .claude/design/v8/ for the owner to pick; the live site stays as is until a pick is built,
  checked and approved for deploy.
- 2026-12-12: Owner on v8: "i liked B but it goes static after first 500ms which was the initial improvementi
  requeted". B (one camera move) is the pick, but the hero must stay alive: the camera move reads as one quick
  lunge and then a still frame. Revision in .claude/design/v8/b2-living/: a longer, evenly paced camera move and a
  slow ambient loop on the hero background (screens drift, light moves) that keeps running after the intro, with a
  visible pause control (WCAG 2.2.2), no loop under reduced motion, paused when the hero is off screen or the tab is
  hidden. Deploy still needs a separate yes.
- 2026-12-12: Owner on b2-living, with a screenshot of the Portfolio screen's whoami terminal capture (huge,
  tilted, text cut mid-word at "Grap"): "fix those issues, change the image it looks bad". "Those issues" are the
  design detector findings reported for b2 (overused fonts Geist and Instrument Serif, the grain raster at 0.05
  opacity, 1.2 line height on the intro line, the glow loop flagged as a marquee; plus the bounce easing advisory).
  The Portfolio screen gets a different real capture; the fixes land in b2-living (comp only, deploy needs a yes).
- 2026-12-13: Owner on the new Portfolio plate (the GitHub contributions panel), with a screenshot of it: "make a
  smily or "HELLO" from contributions on this image only not the actual portfolio one". The hub's plate image gets
  its grid cells repainted to spell HELLO (deliberate art, not data); the portfolio site itself is
  untouched. The heading, the count line and the date range stay as captured. Review found HELLO cut mid-word on
  phones (they see only the left ~50% of the plate), so phones get the owner's other option, a smiley, in the
  left third of the grid; HELLO stays from 760 px up.
- 2026-12-13: Shown b2-living round 3 (HELLO / smiley plate, Archivo + Gloock, all checks passing) with three open
  choices (chapter 1 repeats the calendar; Firefox moves "Gangwar" ~27 px when Gloock swaps in; the bounded WebKit
  intro-cut exception in check.cjs). Owner: "do what you think would be better". Decided: (1) chapter 1 keeps the real
  calendar: the hero's grid is now art (HELLO), so chapter 1 is where the real year shows; (2) Gloock stays
  `font-display: swap`: the swap only shows when the intro does not run (reduced motion, stored pause) on a cold,
  slow first visit, while `optional` would drop the display face on many first visits; (3) the WebKit exception stays,
  bounded (WebKit only, phones, first 1.2 s, at most 26 cuts). Next: build b2-living into public/ with tests first and
  the DESIGN.md typography changes; the deploy still needs a separate yes.
- 2026-12-15: Owner asked for a more professional, designer-grade intro whose animation has a clear purpose. Chosen
  direction, "Elevate B2": keep B2's idea (lit screen, camera move, HELLO / smiley) and art-direct the intro as one
  story: the products switch on in link order, HELLO fills in, the name signs it, the light ends on the CTA (B3).
- 2026-12-15: Shown B3 beside B2. Owner: "B3 is good". Decided: ship B3, with tests first; fix the cut text inside
  the RevLens plate and the name touching the screen on short views; keep the 1199x700 name size.
- 2026-12-18: Owner: "can we implement theme change transition like ( dark mode wipe )". Neither site had a light
  theme. Answers: both sites (abhinesh.codes and portfolio.abhinesh.codes), wipe = a circle growing from the toggle
  (View Transitions API; instant switch without it or with reduced motion). A light theme is designed first: three
  rendered light directions, owner picks, before any site code. Dark stays the default for first visits unless the
  owner decides otherwise.
- 2026-12-18: Owner: "move forward with whatever looks best to you". The light direction and the first-visit default
  are left to be decided after the review; ship to both sites tests first. Deploy still needs a separate yes.
- 2026-12-18: Decided after the review of three light directions: ship "Daylight studio" (warm grey room; the screens,
  the HELLO plate and the Portfolio console stay dark objects; no new images). First visit stays dark; the system
  setting is not followed. The choice is stored per site, with no cookie. Before shipping: soften the far screen,
  remove the hard intro strip edges, even out the two faint control outlines, and stop the chapter images reading grey
  in light. Pages with their own styles (resume, pick) stay dark and have no toggle.
- 2026-12-18: Owner: "update the hello plate to 1,628 contributions and make it fetch latest count". The count line
  leaves the plate images and becomes live text on the plate's screen, read from portfolio.abhinesh.codes/calendar.json
  (the Portfolio's own daily-rebuilt figure; 1,742 on 2026-12-18, so 1,628 was already out of date). The HTML carries
  the latest known count as its fallback; the CSP allows connect-src to that one origin.
- 2026-12-19: Owner, on the shipped circle wipe: "the transition i was looking for was something like it flows like
  small waves and cover the whole screen to transition into a new theme but this works in the mean time". The circle
  stays live for now. A later round replaces it on both sites with a wave-edged sweep of the new theme across the
  whole screen; rendered motion options first, owner picks, before any site code. Owner chose ripples spreading from
  the toggle and saw a sample, then: "forget it for now, will work on it with some other major change". Deferred.
- 2026-12-22: Owner: "lets add embeded button into our site as well" (GitHub's Sponsors iframe snippet). Answers:
  both sites; a styled link in each site's own look to https://github.com/sponsors/strange-exe instead of GitHub's
  iframe (no CSP change, no request to GitHub until clicked, works in both themes); placement chosen in the build and
  shown in screenshots before anything is pushed.
- 2026-12-26: Owner, on chapter 01 (Portfolio, its calendar band): "for the domain hub, we can replace this section
  with the new prepgap project". Chapter 01 is now PrepGap, keeping the full-bleed band: the band shows PrepGap's own
  example gap map from its landing page (covered problems raised, missing ones empty), captured from the live site.
  The Portfolio stays the hero's main button and the screen the intro lands on, so it is still first; the real
  contribution year now shows only as the live count on that screen. The hero's Also row is unchanged (it lists the
  projects that have a screen in the hero set); the 404 page lists PrepGap after the Portfolio.

## Evidence on Hand

Factual one-line descriptions come from A:\Desktop\Portfolio\projects.json and README.md:
- Portfolio: Abhinesh Gangwar's portfolio, B.Tech CSE (AI & ML) at Graphic Era University; AI tools, automation
  systems and full-stack apps.
- Links: a link page that puts the resume first, with a built-in resume viewer, then the featured project and profile links.
  (Dropped from the hub 2026-12-11; the site itself stays up.)
- PrepGap: a web app for coding interview prep that compares LeetCode practice with a goal, shows which topics are
  short of target, and picks what to solve today. (projects.json `prepgap`; the live landing page's own words, "shows
  which topics are short of target, and what to solve today", prepgap.abhinesh.codes, 2026-12-26)
- Revlens AI: a web app for homestay owners that labels guest reviews by sentiment and theme, such as cleanliness or
  WiFi, charts the results, and drafts host replies. (projects.json, revlens.abhinesh.codes)
- Resume: portfolio.abhinesh.codes/resume.html (and resume.pdf).
- Lumiback: a hostel outing log for Graphic Era University. Students tap out and in at the gate with a rotating QR code
  and a GPS check, and wardens see who is out or late.
- ExecFlow: a browser code editor for students that runs Python, C and C++ programs on their own device, works offline,
  and draws code as flowcharts.
No visitor counts, stars or user numbers are on hand: never invent any.

## Product Principles

1. Reach the right site in one look and one click.
2. Never break an old link.
3. Same person across every subdomain.
4. Motion shows the work (the opening tour through each site's chapter). It never delays the links.

## Accessibility & Inclusion

WCAG 2.2 AA. Full keyboard path, `prefers-reduced-motion` gives a static page, and the links work with JS disabled.
