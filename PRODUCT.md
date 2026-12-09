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
(portfolio.abhinesh.codes), Links (links.abhinesh.codes), Lumiback (lumiback.abhinesh.codes) and ExecFlow
(execflow.abhinesh.codes). It also 301-redirects every URL the portfolio used to serve at the apex, so old links keep
working. Success: a visitor picks a site at once, and no old link breaks.

## Positioning

It is the root of one person's own domain: every site it lists is something Abhinesh built and runs.

## Capabilities and Constraints

- Four sites, in this order: Portfolio, Links, Lumiback, ExecFlow (owner's order, 2026-12-06).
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

## Evidence on Hand

Factual one-line descriptions come from A:\Desktop\Portfolio\projects.json and README.md:
- Portfolio: Abhinesh Gangwar's portfolio, B.Tech CSE (AI & ML) at Graphic Era University; AI tools, automation
  systems and full-stack apps.
- Links: a link page that puts the resume first, with a built-in resume viewer, then the featured project and profile links.
- Lumiback: a hostel outing log for Graphic Era University. Students tap out and in at the gate with a rotating QR code
  and a GPS check, and wardens see who is out or late.
- ExecFlow: a browser code editor for students that runs Python, C and C++ programs on their own device, works offline,
  and draws code as flowcharts.
No visitor counts, stars or user numbers are on hand: never invent any.

## Product Principles

1. Reach the right site in one look and one click.
2. Never break an old link.
3. Same person across every subdomain.
4. Motion shows the structure (one domain, four sites). It never delays the links.

## Accessibility & Inclusion

WCAG 2.2 AA. Full keyboard path, `prefers-reduced-motion` gives a static page, and the links work with JS disabled.
