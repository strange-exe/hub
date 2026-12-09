// node --test: guards the parts of the hub that break silently (old links, CSP, the no-JS page, motion rules).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";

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

// The body of the @media block that starts at `start` (braces counted, so nested rules are included).
function mediaBlock(source, start) {
  const open = source.indexOf("{", source.indexOf(start));
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === "{") depth++;
    else if (source[i] === "}" && --depth === 0) return source.slice(open + 1, i);
  }
  throw new Error(`unclosed ${start}`);
}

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
  assert.deepEqual([...html.matchAll(/data-sub="([a-z]+)"/g)].map((m) => m[1]), SITES);
  assert.match(html, /<a class="site is-on" href="https:\/\/portfolio\.abhinesh\.codes\/"/);
  assert.equal([...html.matchAll(/class="site is-on"/g)].length, 1);
  // the headline's subdomain and the Open button both start on Portfolio
  assert.match(html, /<span class="slot-word" data-word>portfolio\.<\/span>/);
  assert.match(html, /<a class="go" href="https:\/\/portfolio\.abhinesh\.codes\/" data-go>/);
  // the brief's sentences: one per site, in order, Portfolio's shown
  assert.deepEqual([...html.matchAll(/<p (?:class="is-on" )?data-desc="([a-z]+)"/g)].map((m) => m[1]), SITES);
  assert.match(html, /<p class="is-on" data-desc="portfolio">/);
  assert.match(html, /<script src="\/assets\/hub\.js" defer><\/script>/);
  assert.match(html, /<script src="\/assets\/tab-icon\.js" defer><\/script>/);
  // each site link is named by its visible name, host and sentence (no aria-label overriding them)
  assert.doesNotMatch(html, /<a class="site[^>]*aria-label/);
  for (const name of ["Portfolio", "Links", "Lumiback", "ExecFlow"]) {
    assert.match(html, new RegExp(`<span class="site-name">${name}</span>`), name);
  }
});

test("one h1 per page, and the home page says whose domain it is", () => {
  for (const page of [html, notFound]) assert.equal([...page.matchAll(/<h1[\s>]/g)].length, 1);
  // the domain is the h1 (the hero visual); the owner's full name is in the visible lead line under it
  assert.match(html, /<h1 class="apex">[\s\S]*abhinesh[\s\S]*\.codes[\s\S]*<\/h1>/);
  assert.match(html, /<p class="lead"><span class="lead-name">I'm Abhinesh Gangwar\.<\/span> [^<]+<\/p>/);
  assert.match(html, /<main[^>]* id="main"/);
});

test("no automatic tour: only visitor input changes the headline and the Open button", () => {
  assert.doesNotMatch(js, /setInterval|setTimeout/, "no timer may switch sites");
  assert.doesNotMatch(js + html + css, /\btour\b/i);
  // select() runs only from input handlers: pointer, focus, keys, and the return to rest when the visitor leaves
  for (const ev of ["pointerenter", "pointerleave", "focusin", "focusout", "keydown"]) assert.match(js, new RegExp(`"${ev}"`), ev);
  assert.match(js, /function rest\(/);
  const calls = [...new Set([...js.matchAll(/\bselect\(([^)]*)\)/g)].map((m) => m[1]).filter((a) => a !== "i"))];
  assert.deepEqual(calls.sort(), ["k", "k >= 0 ? k : 0"].sort(), `select() arguments: ${calls.join(" | ")}`);
  // tests wait on this
  assert.match(js, /root\.dataset\.site = /);
});

test("the Open button: a full label that names the destination at every moment", () => {
  assert.match(html, /<a class="go" href="https:\/\/portfolio\.abhinesh\.codes\/" data-go>\s*<span class="go-text">Open <span class="go-host" data-go-host>portfolio\.abhinesh\.codes<\/span><\/span>\s*<svg class="go-arrow"[^>]*aria-hidden="true"/);
  assert.doesNotMatch(html, /<a class="go"[^>]*aria-label/);
  // the host text and the href change together, before any animation, and the host never fades out
  assert.match(js, /go\.href = sites\[i\]\.href;\s*goHost\.textContent = hosts\[i\];/);
  const hostAnim = js.match(/goHost\.animate\(\[([^\]]*)\]/);
  assert.ok(hostAnim, "the host has an entrance");
  assert.doesNotMatch(hostAnim[1], /opacity/);
  assert.doesNotMatch(js, /onfinish[\s\S]{0,80}goHost/);
  // one box for every destination: hub.js reserves the widest host's size, and the arrow is pinned to the right edge,
  // so neither the edge nor the arrow jumps when the host text changes (it moved by up to 37 px)
  assert.match(js, /go\.style\.minWidth = /);
  assert.match(css, /\.go \{[^}]*justify-content: space-between;/);
});

test("narrow phones: Pause turns icon-only below 380px, so the owner's name never runs into it", () => {
  // at 360px (the common Android width) the 82px "Pause" button left the name a 0px gap
  assert.doesNotMatch(css, /max-width: 359px/);
  assert.match(mediaBlock(css, "@media (max-width: 379px)"), /\.pause-text \{ position: absolute;/);
});

test("desktop index: a site's address never breaks mid-word (its column fits the text)", () => {
  // at a 1024px window the 1.1fr column was 197px and "portfolio.abhinesh.codes" wrapped its last letter
  const desk = mediaBlock(css, "@media (min-width: 960px)");
  assert.match(desk, /\.site \{ grid-template-columns: 30px minmax\(0, 1fr\) max-content 24px;/);
  assert.match(desk, /\.site-host \{[^}]*white-space: nowrap;/);
});

test("Pause stops the CSS hover motion too, as reduced motion does", () => {
  const P = 'html\\[data-motion="paused"\\] ';
  for (const el of [".site-arrow", ".go-arrow", ".site", ".site-name", ".go", ".pause", ".gh"]) {
    assert.match(css, new RegExp(`${P}${el.replace(".", "\\.")}[,\\s][^{]*\\{ transition: none; \\}`), el);
  }
  assert.match(css, new RegExp(`${P}\\.go:hover \\.go-arrow[^{]*\\{ transform: none; \\}`));
  // pressing Pause mid-entrance or mid-swap ends what is moving, at its end state
  assert.match(js, /if \(paused\) for \(const a of document\.getAnimations\(\)\)/);
});

test("motion: entrances only with motion allowed, a static rest for reduced motion, nothing linear, no flashing", () => {
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  const moving = mediaBlock(css, "@media (prefers-reduced-motion: no-preference)");
  const outside = css.replace(moving, "");
  assert.doesNotMatch(outside, /animation:\s*(?!none)[a-z]/, "every CSS animation sits in the no-preference block");
  assert.doesNotMatch(css + js, /\blinear\b/);
  assert.doesNotMatch(css, /infinite/, "nothing on the page loops");
  assert.match(js, /prefers-reduced-motion: reduce/);
  // WebKit writes Animation.commitStyles() as a style attribute, which the CSP refuses (interrupted swaps jumped)
  assert.doesNotMatch(js, /commitStyles\(/);
  // the owner's curves: ease-out entrances, ease-in exits, a spring with a slight overshoot for the interface
  assert.match(css, /--ease-out: cubic-bezier\(0\.16, 1, 0\.3, 1\);/);
  assert.match(css, /--ease-in: cubic-bezier\(0\.7, 0, 0\.84, 0\);/);
  assert.match(css, /--ease-spring: cubic-bezier\(0\.34, 1\.32, 0\.64, 1\);/);
});

test("Pause: the tab icon loops for 7 s, so a Pause control sets html[data-motion=paused]", () => {
  assert.match(html, /<button class="pause" type="button" aria-pressed="false" hidden data-pause>/);
  assert.match(html, /<span class="pause-text">Pause<span class="pause-noun"> motion<\/span><\/span>/);
  assert.match(js, /root\.dataset\.motion = paused \? "paused" : ""/);
  assert.match(js, /attributeFilter: \["data-tab-icon"\]/);
  // .pause sets display, which would beat the hidden attribute (no-JS and reduced motion would show a dead button)
  assert.match(css, /\.pause\[hidden\] \{ display: none; \}/);
  // tab-icon.js still follows the same switch
  assert.match(read("public/assets/tab-icon.js"), /getAttribute\("data-motion"\) !== "paused"/);
});

test("the 404 page lives in the same world and shows the requested path as text on a fixed host", () => {
  const js404 = read("public/assets/404.js");
  assert.match(notFound, /<link rel="stylesheet" href="\/assets\/hub\.css">/);
  assert.match(notFound, /<script src="\/assets\/404\.js" defer><\/script>/);
  assert.match(notFound, /class="slot-sel"/);
  assert.match(notFound, /data-path>\/404</);
  assert.match(notFound, /<a class="go" href="https:\/\/portfolio\.abhinesh\.codes\/" data-try>/);
  const hrefs = [...notFound.matchAll(/<a class="site" href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(hrefs, ["/", ...SITES.map((s) => `https://${s}.abhinesh.codes/`)]);
  assert.match(js404, /replace\(\/\^\\\/\+\/, ""\)/);
  assert.match(js404, /"https:\/\/portfolio\.abhinesh\.codes" \+ tail/);
  assert.doesNotMatch(js404, /innerHTML|insertAdjacentHTML|outerHTML|new URL/);
  // the lockup is decorative (aria-hidden), so the h1 says the path too, as text, for everyone
  assert.match(notFound, /<h1 class="lead">Nothing lives at <span class="lead-path" data-path-said>this address<\/span> on abhinesh\.codes\.<\/h1>/);
  assert.match(js404, /said\.textContent = tail/);
  // the button names what it tries
  assert.match(notFound, /<span class="go-text">Try the same path on <span class="go-host">portfolio\.abhinesh\.codes<\/span><\/span>/);
  // the band breaks between path segments (a <wbr> before each "/", "?" and "&"), not inside one
  assert.match(js404, /createElement\("wbr"\)/);
  assert.match(js404, /createTextNode\(/);
});

test("fonts are self-hosted with their licences, JetBrains Mono is subset, icons and the 404 page exist", () => {
  for (const f of ["public/fonts/geist-latin.woff2", "public/fonts/jetbrains-mono-latin.woff2",
    "public/fonts/Geist-OFL.txt", "public/fonts/JetBrainsMono-OFL.txt", "public/icon.svg",
    "public/apple-touch-icon.png", "public/favicon-32.png", "public/robots.txt", "public/sitemap.xml"]) {
    assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), f);
  }
  // the full latin file was 40,480 bytes; mono only sets hostnames, so it ships the printable ASCII subset
  assert.ok(statSync(new URL("../public/fonts/jetbrains-mono-latin.woff2", import.meta.url)).size < 30000);
  assert.match(css, /src: url\("\/fonts\/jetbrains-mono-latin\.woff2"\) format\("woff2"\);/);
  for (const page of [html, notFound]) {
    assert.match(page, /<link rel="icon" href="\/icon\.svg" type="image\/svg\+xml">/);
    assert.match(page, /<link rel="icon" href="\/favicon-32\.png" type="image\/png" sizes="32x32">/);
    assert.match(page, /<link rel="apple-touch-icon" href="\/apple-touch-icon\.png">/);
  }
});

test("the Kinetic palette: colours live only in :root tokens, and theme-color matches the ground", () => {
  const rootBlock = css.match(/:root \{[\s\S]*?\n\}/)[0];
  for (const [token, hex] of [["--ink", "#111112"], ["--surface", "#1c1b1a"], ["--paper", "#f4f2ee"],
    ["--paper-dim", "#d9d5cf"], ["--muted", "#a7a39c"], ["--rule", "#34322f"], ["--rule-strong", "#6a665f"],
    ["--spot", "#ff5a1f"], ["--spot-hover", "#ff7b4a"], ["--on-spot", "#111112"]]) {
    assert.match(rootBlock, new RegExp(`${token}: ${hex};`), token);
  }
  assert.doesNotMatch(css.replace(rootBlock, ""), /#[0-9a-f]{3,8}\b/i);
  for (const page of [html, notFound]) assert.match(page, /<meta name="theme-color" content="#111112">/);
  // the browser surfaces carry the palette too
  assert.match(css, /::selection \{ background: var\(--spot\); color: var\(--on-spot\); \}/);
  assert.match(css, /:focus-visible \{ outline: 2px solid var\(--spot\);/);
});

test("GitHub link and icons: the mark is hidden, the link is named by its visible host, licences ship", () => {
  assert.match(html, /<a class="gh" href="https:\/\/github\.com\/strange-exe">\s*<svg[^>]*aria-hidden="true"[\s\S]*?<span class="gh-host">github\.com\/strange-exe<\/span>\s*<\/a>/);
  // every inline SVG is decorative
  for (const page of [html, notFound]) {
    for (const [svg] of page.matchAll(/<svg[^>]*>/g)) assert.match(svg, /aria-hidden="true" focusable="false"/, svg);
  }
  const notice = read("public/assets/ICONS-LICENSE.txt");
  assert.match(notice, /Simple Icons/);
  // the arrow is Lucide's arrow-up-right (its diagonal exactly, its corner one unit shorter), which Lucide derives
  // from Feather: both notices ship (https://github.com/lucide-icons/lucide/blob/main/LICENSE)
  const arrow = "M7 17 17 7M8 7h9v9";
  for (const page of [html, notFound]) assert.ok(page.includes(`<path d="${arrow}"/>`));
  assert.match(notice, /Lucide[^\n]*arrow-up-right/);
  assert.match(notice, /ISC License\n\nCopyright \(c\) 2026 Lucide Icons and Contributors/);
  assert.match(notice, /The MIT License \(MIT\)[^\n]*\n\nCopyright \(c\) 2013-present Cole Bemis/);
  assert.doesNotMatch(notice, /arrow[^\n]*drawn for this site/);
});

test("payload: the page's JavaScript stays under 15 KB gzip", () => {
  const size = ["public/assets/hub.js", "public/assets/tab-icon.js"]
    .map((f) => gzipSync(readFileSync(new URL(`../${f}`, import.meta.url)), { level: 9 }).length)
    .reduce((a, b) => a + b, 0);
  assert.ok(size < 15 * 1024, `${size} bytes gzip`);
});

test("wrangler serves the folder as static assets with the 404 page", () => {
  const cfg = JSON.parse(read("wrangler.jsonc").replace(/^\s*\/\/.*$/gm, ""));
  assert.equal(cfg.assets.directory, "./public");
  assert.equal(cfg.assets.not_found_handling, "404-page");
  assert.equal(cfg.main, undefined, "no Worker script: static asset requests are free and unlimited");
  // the apex is attached only at switch-over; until then a deploy must not try to claim it
  for (const r of cfg.routes ?? []) assert.deepEqual(r, { pattern: "abhinesh.codes", custom_domain: true });
});
