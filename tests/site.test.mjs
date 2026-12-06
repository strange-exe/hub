// node --test: guards the parts of the hub that break silently (old links, CSP, the no-JS page, motion rules).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const html = read("public/index.html");
const notFound = read("public/404.html");
const js = read("public/assets/hub.js");
const css = read("public/assets/hub.css");
const headers = read("public/_headers");
const redirects = read("public/_redirects");

const SITES = ["portfolio", "links", "lumiback", "execflow"];
const PORTFOLIO = "https://portfolio.abhinesh.codes";

// Rules as [source, destination, status], comments and blank lines dropped.
const rules = redirects
  .split("\n")
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith("#"))
  .map((l) => l.split(/\s+/));

test("every redirect rule is a well-formed 301 to the portfolio subdomain", () => {
  assert.ok(rules.length > 0);
  for (const r of rules) {
    assert.equal(r.length, 3, r.join(" "));
    assert.match(r[0], /^\/\S*$/, r.join(" "));
    assert.ok(r[1].startsWith(`${PORTFOLIO}/`), r.join(" "));
    assert.equal(r[2], "301", r.join(" "));
  }
  // Cloudflare: 2,000 static + 100 dynamic rules, 1,000 characters a line
  assert.ok(rules.filter((r) => r[0].includes("*")).length <= 100);
  assert.ok(redirects.split("\n").every((l) => l.length <= 1000));
});

test("no catch-all and nothing the hub serves itself is redirected (redirects win over assets)", () => {
  const sources = rules.map((r) => r[0]);
  for (const own of ["/", "/*", "/index.html", "/404.html", "/robots.txt", "/sitemap.xml", "/icon.svg",
    "/apple-touch-icon.png", "/favicon-32.png"]) {
    assert.ok(!sources.includes(own), own);
  }
  assert.ok(!sources.some((s) => s.startsWith("/assets/") || s.startsWith("/fonts/")));
  assert.equal(new Set(sources).size, sources.length, "duplicate sources: the topmost wins silently");
});

test("every old portfolio URL and project page lands on the same path", () => {
  const dest = (src) => rules.find((r) => r[0] === src)?.[1];
  for (const f of ["/resume.pdf", "/resume.html", "/resume.css", "/projects.json", "/site.json", "/profile.json",
    "/og.jpg", "/og.html", "/style.css", "/script.js", "/effects.js", "/icons.js", "/tab-icon.js", "/strange.png",
    "/icon.png", "/icon-192.png"]) {
    assert.equal(dest(f), `${PORTFOLIO}${f}`, f);
  }
  // GitHub project Pages (case-sensitive repo names), both with and without the slash, and deep paths
  for (const repo of ["Blaze", "cipher", "clock", "codesprint", "hourglass", "MiniGit", "pass", "quotes", "setu",
    "spacehub", "Welcome", "task-ai", "pick", "shots"]) {
    assert.equal(dest(`/${repo}`), `${PORTFOLIO}/${repo}/`, repo);
    assert.equal(dest(`/${repo}/*`), `${PORTFOLIO}/${repo}/:splat`, `${repo}/*`);
  }
});

test("strict CSP and security headers on every path", () => {
  const block = headers.split(/\n(?=\S)/).find((b) => b.startsWith("/*\n"));
  assert.ok(block, "a /* rule");
  const csp = block.match(/Content-Security-Policy: (.+)/)[1];
  for (const d of ["default-src 'none'", "script-src 'self'", "style-src 'self'", "object-src 'none'",
    "base-uri 'none'", "frame-ancestors 'none'", "form-action 'none'"]) {
    assert.ok(csp.includes(d), d);
  }
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/);
  // Cloudflare Web Analytics injects /beacon.min.js/<version> at the edge (seen on the first live deploy). Allow that
  // one path, as the links site does; never the whole host. It reports to /cdn-cgi/rum, covered by connect-src 'self'.
  // https://developers.cloudflare.com/web-analytics/faq/
  assert.match(csp, /script-src 'self' https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js\/;/);
  assert.doesNotMatch(csp, /static\.cloudflareinsights\.com(?!\/beacon\.min\.js)/);
  assert.match(csp, /connect-src 'self';/);
  // the one allowed inline style: icon.svg's <style>, which tab-icon.js copies into the page
  const svgStyle = read("public/icon.svg").match(/<style>([\s\S]*?)<\/style>/)[1];
  const hash = createHash("sha256").update(svgStyle).digest("base64");
  assert.ok(csp.includes(`style-src 'self' 'sha256-${hash}'`), `icon.svg style hash sha256-${hash}`);
  assert.match(block, /X-Content-Type-Options: nosniff/);
  assert.match(block, /Referrer-Policy: strict-origin-when-cross-origin/);
});

test("no inline script, inline style or style attribute in the pages (CSP would block them)", () => {
  for (const page of [html, notFound]) {
    assert.doesNotMatch(page, /<script(?![^>]*\ssrc=)[^>]*>/);
    assert.doesNotMatch(page, /<style/);
    assert.doesNotMatch(page, /\sstyle="/);
    assert.doesNotMatch(page, /\son[a-z]+="/);
  }
});

test("without JS the page is four real links, Portfolio selected, in the owner's order", () => {
  const hrefs = [...html.matchAll(/<a class="site[^"]*" href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(hrefs, SITES.map((s) => `https://${s}.abhinesh.codes/`));
  assert.match(html, /<a class="go" href="https:\/\/portfolio\.abhinesh\.codes\/"/);
  assert.match(html, /<span class="sub" data-slot>portfolio<\/span>/);
  assert.match(html, /<h1/);
  assert.match(html, /<main id="main"/);
  assert.match(html, /<script src="\/assets\/hub\.js" defer><\/script>/);
});

test("the hostname is the menu too: a pointer link kept out of the tab order, with a stable description block", () => {
  assert.match(html, /<a class="url" href="https:\/\/portfolio\.abhinesh\.codes\/" tabindex="-1" aria-hidden="true" data-url>/);
  assert.match(js, /go\.href = url\.href = s\.href/);
  // all four descriptions in one grid cell, so the Open button never moves while the slot cycles
  assert.deepEqual([...html.matchAll(/data-desc="([a-z]+)"/g)].map((m) => m[1]), SITES);
  assert.match(css, /\.desc p \{ grid-area: 1 \/ 1;/);
  // one toggle pattern: a constant "Pause" name with aria-pressed, no label swap
  assert.doesNotMatch(js, /Play/);
});

test("the 404 page shows the requested path as text and links to it on a fixed host", () => {
  const js404 = read("public/assets/404.js");
  assert.match(notFound, /<script src="\/assets\/404\.js" defer><\/script>/);
  assert.match(js404, /replace\(\/\^\\\/\+\/, ""\)/);
  assert.match(js404, /"https:\/\/portfolio\.abhinesh\.codes" \+ tail/);
  assert.match(js404, /shown\.textContent = tail/);
  assert.doesNotMatch(js404, /innerHTML|new URL/);
});

test("the AG mark loops on the links site's timing, starts only on a running clock, and stops whole on Pause", () => {
  assert.match(html, /<svg class="mark"[^>]*data-mark>\s*<g class="strokes">/);
  assert.match(css, /\.mark\.looping \.strokes path \{ stroke-dasharray: var\(--len\); animation: ag-loop 7s 0\.15s infinite both; \}/);
  assert.match(css, /:root\[data-motion="paused"\] \.mark\.looping \.strokes path \{ animation: none; stroke-dasharray: none; \}/);
  // the loop sits inside the no-preference block, so reduced motion keeps the static mark
  const block = css.slice(css.indexOf("@media (prefers-reduced-motion: no-preference)"));
  assert.ok(block.indexOf("ag-loop") > 0 && block.indexOf("ag-loop") < block.indexOf("\n}\n"));
  assert.match(js, /typeof t !== "number" \|\| t <= 0/);
  assert.match(js, /mark\.classList\.add\("looping"\)/);
});

test("motion: a Pause control, reduced motion respected, the hidden tab stops the loop", () => {
  assert.match(html, /<button[^>]*class="pause"[^>]*aria-pressed="false"/);
  assert.match(js, /prefers-reduced-motion: reduce/);
  assert.match(js, /visibilitychange/);
  assert.match(js, /dataset\.motion = paused \? "paused" : ""/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  // .pause sets display, which would beat the hidden attribute (no-JS and reduced motion showed a dead button)
  assert.match(css, /\.pause\[hidden\] \{ display: none; \}/);
  // nothing linear (owner's animation brief)
  assert.doesNotMatch(css, /\blinear\b/);
});

test("fonts are self-hosted with their licences, and the 404 page and icons exist", () => {
  for (const f of ["public/fonts/geist-latin.woff2", "public/fonts/jetbrains-mono-latin.woff2",
    "public/fonts/Geist-OFL.txt", "public/fonts/JetBrainsMono-OFL.txt", "public/icon.svg",
    "public/apple-touch-icon.png", "public/favicon-32.png", "public/robots.txt", "public/sitemap.xml"]) {
    assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), f);
  }
  assert.match(html, /<link rel="icon" href="\/icon\.svg" type="image\/svg\+xml">/);
  assert.match(html, /<link rel="apple-touch-icon" href="\/apple-touch-icon\.png">/);
  assert.match(notFound, /href="https:\/\/portfolio\.abhinesh\.codes\/"/);
});

test("the Klein Cobalt palette: colours live only in :root tokens, and theme-color matches the ground", () => {
  const rootBlock = css.match(/:root \{[\s\S]*?\n\}/)[0];
  for (const [token, hex] of [["--bg", "#1b2a94"], ["--text", "#f6f5ff"], ["--accent", "#ffa3c8"], ["--cta", "#ffa3c8"],
    ["--on-cta", "#1b2a94"], ["--apex", "#a3acea"], ["--muted", "#b3bbf0"]]) {
    assert.match(rootBlock, new RegExp(`${token}: ${hex};`), token);
  }
  // no raw colour outside the token block (the old hard-coded #3a3f48 and #ffffff drifted from the palette)
  assert.doesNotMatch(css.replace(rootBlock, ""), /#[0-9a-f]{3,8}\b/i);
  for (const page of [html, notFound]) assert.match(page, /<meta name="theme-color" content="#1b2a94">/);
});

test("icons: GitHub is an icon link with a name, each site row has a hidden line icon, licences ship", () => {
  assert.match(html, /<a class="gh" href="https:\/\/github\.com\/strange-exe" aria-label="GitHub: strange-exe">\s*<svg[^>]*aria-hidden="true"/);
  assert.doesNotMatch(html, /gh-short|gh-long/);
  const rows = [...html.matchAll(/<a class="site[^"]*"[^>]*>\s*(<svg[^>]*>)/g)];
  assert.equal(rows.length, 4);
  for (const [, svg] of rows) assert.match(svg, /class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"/);
  assert.equal([...notFound.matchAll(/<a class="site"[^>]*>\s*<svg class="ico"/g)].length, 4);
  const notice = read("public/assets/ICONS-LICENSE.txt");
  assert.match(notice, /ISC License/);
  assert.match(notice, /Simple Icons/);
});

test("the Open button: label, host in its own swap target, and an arrow chip that turns on hover", () => {
  assert.match(html, /<a class="go" href="https:\/\/portfolio\.abhinesh\.codes\/" data-go>\s*<span class="go-label">Open <span class="go-host" data-go-host>portfolio\.abhinesh\.codes<\/span><\/span>\s*<span class="go-chip" aria-hidden="true">/);
  assert.match(css, /\.go:hover \.go-chip svg \{ transform: rotate\(45deg\); \}/);
  assert.match(css, /\.go:hover \{ background: var\(--cta-hover\); \}/);
  // the host swap runs only with motion allowed
  assert.match(js, /if \(!reduce\.matches && goHost\.animate\)/);
});

test("wrangler serves the folder as static assets with the 404 page", () => {
  const cfg = JSON.parse(read("wrangler.jsonc").replace(/^\s*\/\/.*$/gm, ""));
  assert.equal(cfg.assets.directory, "./public");
  assert.equal(cfg.assets.not_found_handling, "404-page");
  assert.equal(cfg.main, undefined, "no Worker script: static asset requests are free and unlimited");
  // the apex is attached only at switch-over; until then a deploy must not try to claim it
  for (const r of cfg.routes ?? []) assert.deepEqual(r, { pattern: "abhinesh.codes", custom_domain: true });
});
