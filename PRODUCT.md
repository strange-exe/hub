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

The front door of abhinesh.codes. It sends each visitor to one of four sites on subdomains: Portfolio
(portfolio.abhinesh.codes), Revlens AI (revlens.abhinesh.codes), Lumiback (lumiback.abhinesh.codes) and ExecFlow
(execflow.abhinesh.codes). It also 301-redirects every URL the portfolio used to serve at the apex, so old links keep
working. Success: a visitor picks a site at once, and no old link breaks.

## Positioning

It is the root of one person's own domain: every site it lists is something Abhinesh built and runs.

## Capabilities and Constraints

- Four sites, in this order: Portfolio, Revlens AI, Lumiback, ExecFlow (owner's 2026-12-06 order, with Revlens AI in
  the slot Links held, 2026-12-11), plus a Resume link.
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

## Evidence on Hand

Factual one-line descriptions come from A:\Desktop\Portfolio\projects.json and README.md:
- Portfolio: Abhinesh Gangwar's portfolio, B.Tech CSE (AI & ML) at Graphic Era University; AI tools, automation
  systems and full-stack apps.
- Links: a link page that puts the resume first, with a built-in resume viewer, then the featured project and profile links.
  (Dropped from the hub 2026-12-11; the site itself stays up.)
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
