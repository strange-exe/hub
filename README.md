# abhinesh.codes

The front door of [abhinesh.codes](https://abhinesh.codes): Abhinesh Gangwar's name and work, with a link to each
project. The [portfolio](https://portfolio.abhinesh.codes) comes first and is the main button, then
[PrepGap](https://prepgap.abhinesh.codes), [Revlens AI](https://revlens.abhinesh.codes),
[Lumiback](https://lumiback.abhinesh.codes), [ExecFlow](https://execflow.abhinesh.codes) and the
[resume](https://portfolio.abhinesh.codes/resume.html).

The page is set like a short film ("Chapters"): an intro of one camera move from a wide shot of four project screens
to the portfolio's lit screen, behind a giant name, then a statement whose words light as you scroll, then one chapter
per project, each shown through one real detail of that site. After the intro a slow ambient loop keeps the hero
moving; a "Pause motion" button in the top bar stops it, and the choice is remembered. Once per browser tab session,
when a visit starts at the top, the intro plays and the page then glides through itself and back to the top (about
17 s). A "Skip tour" button and the Esc key stop it and return to the top; any scroll, touch, press or key (Tab
included, unless it lands on the button) hands control back where the visitor is. The intro and the tour never run
with reduced motion, after a #hash link or a restored scroll; with reduced motion nothing loops either, and without
JavaScript the page is complete and does not move.

It also keeps old links working. The portfolio used to live at the apex, so every path it served there (and the GitHub
project pages GitHub served under it, such as `/codesprint/`) gets a 301 to the same path on portfolio.abhinesh.codes.
See `public/_redirects`.

## Stack

Plain HTML, CSS and a little JavaScript, with no build step, served as
[Cloudflare Workers static assets](https://developers.cloudflare.com/workers/static-assets/):

- `public/`: everything that ships. `_headers` sets the CSP and security headers, `_redirects` holds the 301 map, and
  `404.html` is the not-found page.
- `public/assets/chapters.css` styles both pages and holds the intro and the ambient loop (CSS animations);
  `intro.js` (in `<head>`) decides whether the intro plays, ends it, and builds the "Pause motion" control;
  `chapters.js` runs the scroll reveals, the statement's word lighting and the clock; `tour.js` is the opening tour;
  `404.js` shows the requested path on the not-found page. `count.js` updates the contribution count on the hero's
  Portfolio screen from the Portfolio's `calendar.json` (the page's own figure stays if that fails). `theme.js` (in
  `<head>`, before the stylesheets) sets the dark or light theme and runs the theme control's circular wipe;
  `theme-light.css` holds the light theme. Dark is the default; the choice is kept in `localStorage` (`theme`).
- `wrangler.jsonc`: no Worker script, so requests are free static asset requests. Until the domain switch-over it
  deploys to workers.dev only; the apex Custom Domain route is noted in a comment there.
- Fonts: Archivo and Gloock (latin subsets), self-hosted under the SIL Open Font License; the licences sit beside
  the files in `public/fonts/`.
- Images in `public/img/` are graded crops of the projects' own public screens (AVIF with WebP fallback).
- Icons: Lucide arrows, sun, moon and heart (ISC) drawn inline; notice in `public/assets/ICONS-LICENSE.txt`.

## Develop

```sh
npm test                              # node --test: redirects, CSP, structure, no-JS page, tour and motion rules
python -m http.server 4180 --directory public
```

The CSP allows one inline style by hash: `icon.svg`'s own `<style>` block (the light and dark variants of the icon),
which applies when the icon is opened directly. If you edit `icon.svg`, the tests print the new hash for
`public/_headers`.

The pages ask for every file in `public/assets/` with a version, `?v=` and the first 8 hex digits of the file's
sha256 (LF line endings): `/assets/*` is cached for an hour and the pages are not, so a changed stylesheet or script
needs a new URL. If you edit one, the tests print its new URL for `index.html` and `404.html`.

## Deploy

Cloudflare Workers Builds deploys `main` (`npx wrangler deploy`). Wrangler is pinned to an exact version in
`package.json` and `package-lock.json`, so every deploy uses the same reviewed release; upgrading it is a deliberate
commit (`npm install --save-dev --save-exact wrangler@<version>`).
