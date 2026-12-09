# abhinesh.codes

The front door of [abhinesh.codes](https://abhinesh.codes). It links to the four sites on the domain:
[portfolio](https://portfolio.abhinesh.codes), [links](https://links.abhinesh.codes),
[Lumiback](https://lumiback.abhinesh.codes) and [ExecFlow](https://execflow.abhinesh.codes).

The page is a two-ink poster whose headline is the address, `portfolio.abhinesh.codes`, with the subdomain in an
orange band. Point at or focus a site in the list and the subdomain re-sets to it letter by letter, and the button
names and opens it; move away and it returns to the portfolio. Nothing changes on its own. A Pause button stops the
animated tab icon, and reduced-motion settings make every change instant. Without JavaScript the page is four plain
links. The look is documented in `DESIGN.md`.

It also keeps old links working. The portfolio used to live at the apex, so every path it served there (and the GitHub
project pages GitHub served under it, such as `/codesprint/`) gets a 301 to the same path on portfolio.abhinesh.codes.
See `public/_redirects`.

## Stack

Plain HTML, CSS and a little JavaScript, with no build step, served as
[Cloudflare Workers static assets](https://developers.cloudflare.com/workers/static-assets/):

- `public/`: everything that ships. `_headers` sets the CSP and security headers, `_redirects` holds the 301 map, and
  `404.html` is the not-found page.
- `wrangler.jsonc`: no Worker script, so requests are free static asset requests. Until the domain switch-over it
  deploys to workers.dev only; the apex Custom Domain route is noted in a comment there.
- Fonts: Geist (latin subset) and JetBrains Mono (printable ASCII subset, made with fontTools), self-hosted under the
  SIL Open Font License; the licences sit beside the files in `public/fonts/`.
- Icons: the Simple Icons GitHub mark (CC0) and a few drawn inline SVGs; notice in `public/assets/ICONS-LICENSE.txt`.
- `public/assets/tab-icon.js`: the animated AG tab icon, the same file the portfolio and links site ship.

## Develop

```sh
npm test                              # node --test: redirects, CSP, no-JS page, motion rules
python -m http.server 4180 --directory public
```

The CSP allows one inline style by hash: `icon.svg`'s own `<style>` block, which `tab-icon.js` copies into the page to
read the icon's colours. If you edit `icon.svg`, the tests print the new hash for `public/_headers`.

## Deploy

Cloudflare Workers Builds deploys `main` (`npx wrangler deploy`). Wrangler is pinned to an exact version in
`package.json` and `package-lock.json`, so every deploy uses the same reviewed release; upgrading it is a deliberate
commit (`npm install --save-dev --save-exact wrangler@<version>`).
