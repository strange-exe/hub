// node --test: guards the parts of the hub that break silently (old links, CSP, the no-JS page, the opening tour's
// rules, payload). Browser checks (layout, axe, the tour in three engines) live outside the repo; see README.md.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, statSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { execFileSync } from "node:child_process";
import { dirname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC = join(ROOT, "public");
// Line endings normalised: with core.autocrlf=true a Windows checkout has CRLF text files, and the patterns below are
// written for LF (CI on Linux checks out LF).
const read = (f) => readFileSync(join(ROOT, f), "utf8").replaceAll("\r\n", "\n");
// The version a page puts on an /assets/ URL: the first 8 hex of the sha256 of the file's text (LF line endings), so
// an edited script or stylesheet gets a new URL and no browser pairs a new page with an hour-old cached copy
// (/assets/* is cached for an hour, the pages are revalidated on every visit).
const ver = (f) => createHash("sha256").update(read(`public/${f}`)).digest("hex").slice(0, 8);
const asset = (f) => `/${f}?v=${ver(f)}`;
// A missing file reads as "" here, so each test that needs it fails on its own with a clear message.
const maybe = (f) => (existsSync(join(ROOT, f)) ? read(f) : "");
const html = maybe("public/index.html");
const notFound = maybe("public/404.html");
const css = maybe("public/assets/chapters.css");
const js = maybe("public/assets/chapters.js");
const tour = maybe("public/assets/tour.js");
const intro = maybe("public/assets/intro.js");
const headers = read("public/_headers");
const redirects = read("public/_redirects");

const PORTFOLIO = "https://portfolio.abhinesh.codes";
const SITES = ["https://portfolio.abhinesh.codes/", "https://revlens.abhinesh.codes/", "https://lumiback.abhinesh.codes/",
  "https://execflow.abhinesh.codes/"];
const RESUME = "https://portfolio.abhinesh.codes/resume.html";
// sha256 of the RevLens plates re-cropped at the b3 ship (2026-12-15), so the plate with a cut row of text never returns.
const REVLENS_960 = {
  avif: "80904239a176f8c6981005a89974f01536f1eee80d03a6097cf7d76eb14492e7",
  webp: "392e047b7dc2d01b5a81e17b521e30e78c9049bd616c1e018c607b2db5598cf7",
};
// The owner, 2026-12-11: "get rid of the 4 sites 1 domain thing, its bad".
const BANNED = [/four sites/i, /\b4 sites\b/i, /one domain/i, /one address/i, /under one/i, /built and run/i];

// Every file under public/, as paths relative to it with forward slashes.
const files = readdirSync(PUBLIC, { recursive: true, withFileTypes: true })
  .filter((d) => d.isFile())
  .map((d) => posix.join(...join(d.parentPath ?? d.path, d.name).slice(PUBLIC.length + 1).split(/[\\/]/)));
const TEXT = /\.(html|js|css|txt|xml|svg|json)$|^_headers$|^_redirects$/;

// Rules as [source, destination, status], comments and blank lines dropped.
const rules = redirects
  .split("\n")
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith("#"))
  .map((l) => l.split(/\s+/));

// The body of the block that starts at `start` (braces counted, so nested rules are included).
function block(source, start) {
  const at = source.indexOf(start);
  assert.ok(at >= 0, `missing ${start}`);
  const open = source.indexOf("{", at);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === "{") depth++;
    else if (source[i] === "}" && --depth === 0) return source.slice(open + 1, i);
  }
  throw new Error(`unclosed ${start}`);
}

// Local URLs a page asks for: href, src and every srcset candidate (absolute paths only; external links skipped).
function localRefs(page) {
  const out = [];
  for (const m of page.matchAll(/\s(?:href|src)="([^"]+)"/g)) out.push(m[1]);
  for (const m of page.matchAll(/\ssrcset="([^"]+)"/g)) for (const c of m[1].split(",")) out.push(c.trim().split(/\s+/)[0]);
  return out.filter((u) => !/^(https?:|mailto:|#)/.test(u));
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

test("_redirects is byte-for-byte the reviewed map (every old portfolio URL keeps its 301)", () => {
  // Line endings normalised, because a Windows checkout with core.autocrlf may write CRLF. Changing the map is a
  // deliberate act: update this hash in the same commit.
  const lf = redirects.replace(/\r\n/g, "\n");
  assert.equal(createHash("sha256").update(lf).digest("hex"), "90d4c55679eb5eae47343b5ecf0789ddc0ef12ec534b172dd9343363d2318d78");
  let committed = null;
  try {
    committed = execFileSync("git", ["show", "HEAD:public/_redirects"], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  } catch { /* no git or no history (e.g. a tarball): the pinned hash above still holds */ }
  if (committed !== null) assert.equal(lf, committed.replace(/\r\n/g, "\n"), "public/_redirects differs from HEAD");
});

test("no catch-all and nothing the hub serves itself is redirected (redirects win over assets)", () => {
  const sources = rules.map((r) => r[0]);
  for (const own of ["/", "/*", "/index.html", "/404.html", "/robots.txt", "/sitemap.xml", "/icon.svg",
    "/apple-touch-icon.png", "/favicon-32.png"]) {
    assert.ok(!sources.includes(own), own);
  }
  assert.ok(!sources.some((s) => /^\/(assets|fonts|img)\//.test(s)));
  assert.equal(new Set(sources).size, sources.length, "duplicate sources: the topmost wins silently");
  // nothing the hub ships sits at a redirected path
  for (const f of files) assert.ok(!sources.includes(`/${f}`), f);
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
  const rule = headers.split(/\n(?=\S)/).find((b) => b.startsWith("/*\n"));
  assert.ok(rule, "a /* rule");
  const csp = rule.match(/Content-Security-Policy: (.+)/)[1];
  for (const d of ["default-src 'none'", "script-src 'self'", "style-src 'self'", "object-src 'none'",
    "base-uri 'none'", "frame-ancestors 'none'", "form-action 'none'", "img-src 'self' data:", "font-src 'self'"]) {
    assert.ok(csp.includes(d), d);
  }
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/);
  // Cloudflare Web Analytics injects /beacon.min.js/<version> at the edge (seen on the first live deploy). Allow that
  // one path, as the links site does; never the whole host. It reports to /cdn-cgi/rum, covered by connect-src 'self'.
  // https://developers.cloudflare.com/web-analytics/faq/
  assert.match(csp, /script-src 'self' https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js\/;/);
  assert.doesNotMatch(csp, /static\.cloudflareinsights\.com(?!\/beacon\.min\.js)/);
  assert.match(csp, /connect-src 'self';/);
  // One hash and no nonce: no page has an inline <style> or style attribute and no script inserts one (the scripts set
  // CSSOM properties only, which style-src does not govern). The one hash is icon.svg's own <style> block (its light
  // and dark variants), which applies when the icon is opened directly; it has to match the file it names (ship
  // review: dropping it changed how the icon renders opened directly, and its effect on the tab icon in Firefox and
  // Safari was never checked).
  const svgStyle = read("public/icon.svg").match(/<style>([\s\S]*?)<\/style>/)[1];
  const hash = createHash("sha256").update(svgStyle).digest("base64");
  assert.match(csp, /(^|; )style-src 'self' 'sha256-[A-Za-z0-9+/=]+';/);
  assert.ok(csp.includes(`style-src 'self' 'sha256-${hash}';`), `icon.svg style hash sha256-${hash}`);
  assert.equal([...csp.matchAll(/'(sha256|sha384|sha512|nonce)-/g)].length, 1, "exactly one hash, no nonce");
  assert.match(rule, /X-Content-Type-Options: nosniff/);
  assert.match(rule, /Referrer-Policy: strict-origin-when-cross-origin/);
});

test("no inline script, inline style, style attribute or handler attribute in the pages (CSP would block them)", () => {
  for (const page of [html, notFound]) {
    assert.doesNotMatch(page, /<script(?![^>]*\ssrc=)[^>]*>/);
    assert.doesNotMatch(page, /<style/);
    assert.doesNotMatch(page, /\sstyle="/);
    assert.doesNotMatch(page, /\son[a-z]+="/);
  }
  // nor do the scripts write one: state goes through data attributes and CSSOM custom properties only
  for (const f of files.filter((f) => f.endsWith(".js"))) {
    const src = read(`public/${f}`);
    assert.doesNotMatch(src, /createElement\("(style|script)"\)|setAttribute\("(style|on[a-z]+)"|\.cssText|innerHTML|insertAdjacentHTML|outerHTML|document\.write/, f);
  }
});

test("structure: Portfolio first and primary, then Revlens AI, Lumiback, ExecFlow, and the Resume link", () => {
  const hrefs = [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1]);
  // the first link on the page is the orange CTA to the portfolio
  assert.equal(hrefs[0], SITES[0]);
  assert.match(html, /<a class="cta" href="https:\/\/portfolio\.abhinesh\.codes\/">/);
  assert.equal([...html.matchAll(/class="cta"/g)].length, 1, "one primary action");
  // the hero's Also row: the three projects, then the resume
  const also = html.match(/<nav class="also"[^>]*>([\s\S]*?)<\/nav>/)[1];
  assert.deepEqual([...also.matchAll(/href="([^"]+)"/g)].map((m) => m[1]), [...SITES.slice(1), RESUME]);
  // one chapter per site, in the owner's order, each titled by a real link with its sentence as the description
  const chapters = [...html.matchAll(/<a class="ch-link" href="([^"]+)" aria-describedby="(d\d)">([^<]+)<\/a>/g)];
  assert.deepEqual(chapters.map((m) => m[1]), SITES);
  assert.deepEqual(chapters.map((m) => m[3]), ["Portfolio", "Revlens AI", "Lumiback", "ExecFlow"]);
  for (const m of chapters) assert.match(html, new RegExp(`<p class="ch-desc" id="${m[2]}">[^<]{40,}`), m[2]);
  // every site link appears in the no-JS HTML (the page is complete without JS)
  for (const s of [...SITES, RESUME]) assert.ok(hrefs.includes(s), s);
});

test("one h1 per page; the home page's h1 is the owner's name", () => {
  for (const page of [html, notFound]) assert.equal([...page.matchAll(/<h1[\s>]/g)].length, 1);
  assert.match(html, /<h1 class="name" data-name>\s*<span class="w w1">Abhinesh<\/span>\s*<span class="w w2"><em>Gangwar<\/em><\/span>\s*<\/h1>/);
  assert.match(html, /<title>Abhinesh Gangwar: abhinesh\.codes<\/title>/);
  assert.match(html, /<html lang="en">/);
  assert.match(html, /<main class="chapters" id="sites">/);
});

test("the Links site is gone: no links.abhinesh.codes anywhere in public/", () => {
  for (const f of files.filter((f) => TEXT.test(posix.basename(f)))) {
    assert.doesNotMatch(read(`public/${f}`), /links\.abhinesh\.codes/i, f);
  }
  assert.ok(!files.some((f) => /(^|\/)(ch\d-)?links[-.]/i.test(f)), "a links-* image ships");
});

test("no count or domain framing in any page or script (owner, 2026-12-11)", () => {
  for (const f of files.filter((f) => /\.(html|js)$/.test(f))) {
    const text = read(`public/${f}`);
    for (const re of BANNED) assert.doesNotMatch(text, re, `${f}: ${re}`);
  }
});

// The repo's own descriptions are read by visitors too (GitHub, npm metadata): the same ban applies, and they describe
// the shipped design, not the Kinetic one it replaced (review, 2026-12-11). PRODUCT.md is the owner's dated record and
// quotes the old wording, so it is not scanned.
test("the package description, README and DESIGN.md use none of the banned phrases and describe Chapters", () => {
  const pkg = JSON.parse(read("package.json"));
  for (const [name, text] of [["package.json description", pkg.description], ["README.md", read("README.md")], ["DESIGN.md", read("DESIGN.md")]]) {
    for (const re of BANNED) assert.doesNotMatch(text, re, `${name}: ${re}`);
  }
  const design = read("DESIGN.md");
  for (const stale of [/JetBrains Mono/, /hub\.css/, /tab-icon/, /Kinetic Address/, /Don't\*\* add a timer, tour/]) {
    assert.doesNotMatch(design, stale, `DESIGN.md still describes Kinetic: ${stale}`);
  }
  assert.match(design, /chapters\.css/);
  assert.match(design, /tour\.js/);
  // The v8 B2 ship (owner, 2026-12-13): Archivo and Gloock replaced Geist and Instrument Serif, the grain layer is
  // gone, and the hero plate is the contributions panel, not the terminal card.
  assert.match(design, /intro\.js/);
  assert.match(design, /Archivo/);
  assert.match(design, /Gloock/);
  for (const [name, text] of [["README.md", read("README.md")], ["DESIGN.md", design]]) {
    for (const stale of [/Geist/, /Instrument Serif/, /\bgrain\b/i, /terminal card/, /--spring/]) {
      assert.doesNotMatch(text, stale, `${name} still describes the pre-b2 design: ${stale}`);
    }
  }
  // The b3 ship (owner, 2026-12-15, "B3 is good"): DESIGN.md describes the intro with a purpose (products lit in link
  // order, the grid fill, the name, the light on the CTA), its tokens and the b3 type scale, not B2's timings.
  for (const now of [/--ease-cam/, /--ease-land/, /--ease-sweep/, /--bloom/, /steps\(45, end\)/, /cta-sheen/, /3950ms/,
    /clamp\(36px, 4\.4vw, 64px\)/, /line-height 1\.12/, /Pause motion/, /[Rr]educed motion/, /56px/]) {
    assert.match(design, now, `DESIGN.md does not describe b3: ${now}`);
  }
  for (const stale of [/3700ms/, /clamp\(64px, 11\.4vw, 180px\)/, /line-height 1\.08/, /52px/, /from 3020/]) {
    assert.doesNotMatch(design, stale, `DESIGN.md still describes B2: ${stale}`);
  }
});

// The b3 intro (owner, 2026-12-15): the products switch on in the order of their links, the Portfolio grid fills in
// and says HELLO, the name signs it, and the light ends on the CTA. Timing and frames are checked in a browser by the
// comp's check.cjs; these keep the contract that would break silently.
test("the b3 intro: tokens, beats in link order, a stepped grid fill, the CTA light last, all inside the motion block", () => {
  const root = css.match(/:root \{[\s\S]*?\n\}/)?.[0] ?? "";
  for (const [token, value] of [["--ease-cam", "cubic-bezier(0.32, 0.12, 0.3, 1)"], ["--ease-land", "cubic-bezier(0.22, 1, 0.36, 1)"],
    ["--ease-sweep", "cubic-bezier(0.45, 0, 0.2, 1)"], ["--bloom", "rgba(46, 204, 143, 0.075)"]]) {
    assert.ok(root.includes(`${token}: ${value};`), token);
  }
  const motion = block(css, "@media (prefers-reduced-motion: no-preference) {");
  const phones = block(css, "@media (max-width: 759px) and (prefers-reduced-motion: no-preference) {");
  for (const rule of [
    'html[data-intro="running"] .rig { animation: cam 3400ms var(--ease-cam) both;',
    // RevLens, Lumiback, ExecFlow: the order of the links in the foot, 220 ms apart, each with its link's tick
    'html[data-intro="running"] .scr-r .glass img, html[data-intro="running"] .scr-r .spill { animation: screen-on 420ms var(--ease-out) 300ms both; }',
    'html[data-intro="running"] .scr-l .glass img, html[data-intro="running"] .scr-l .spill { animation: screen-on 420ms var(--ease-out) 520ms both; }',
    'html[data-intro="running"] .scr-e .glass img, html[data-intro="running"] .scr-e .spill { animation: screen-on 420ms var(--ease-out) 740ms both; }',
    'html[data-intro="running"] .also [href*="revlens"]::after { animation: tick 900ms var(--ease-out) 300ms both; }',
    'html[data-intro="running"] .also [href*="lumiback"]::after { animation: tick 900ms var(--ease-out) 520ms both; }',
    'html[data-intro="running"] .also [href*="execflow"]::after { animation: tick 900ms var(--ease-out) 740ms both; }',
    'html[data-intro="running"] .scr-p .glass picture::after { animation: fill 1200ms steps(45, end) 1500ms both; }',
    'html[data-intro="running"] .w1 { animation: land 800ms var(--ease-land) 2600ms backwards; }',
    'html[data-intro="running"] .w2 { animation: land-2 800ms var(--ease-land) 2750ms backwards; }',
    'html[data-intro="running"] .cta::after { animation: cta-sheen 800ms var(--ease-sweep) 3150ms both; }',
  ]) assert.ok(motion.includes(rule), rule);
  assert.ok(phones.includes('html[data-intro="running"] .scr-p .glass picture::after { animation: fill 1550ms steps(45, end) 1150ms both; }'), "phone grid fill");
  for (const k of ["fill", "cta-sheen", "tick", "screen-on"]) assert.match(css, new RegExp(`@keyframes ${k} \\{`), k);
  // stepped timing is the grid fill's alone (one grid column per step)
  const code = css.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.deepEqual([...code.matchAll(/^.*\bsteps\(.*$/gm)].map((m) => m[0].match(/animation: (\S+)/)[1]), ["fill", "fill"]);
  // the rest frame is static and complete outside the motion block: the cover off the glass, the CTA's light off the
  // button, the passing screens hidden, the scrims and the power-on layer at their rest values
  const outside = css.replace(motion, "").replace(phones, "");
  assert.match(block(outside, ".scr-p .glass picture::after {"), /transform: translateX\(101%\);/);
  assert.match(block(outside, ".cta::after {"), /transform: translateX\(-101%\);/);
  assert.match(outside, /\.scr-r, \.scr-l, \.scr-e \{ opacity: 0; visibility: hidden; \}/);
  assert.match(block(outside, ".set-veil {"), /opacity: 0;/);
  assert.match(outside, /\.set-power \{ position: absolute; inset: 0; background: var\(--ink\); opacity: 0; \}/);
  // the intro ends on the CTA light's animationend, with the name's landing as the fallback for an engine that drops it
  assert.match(intro, /if \(e\.animationName === "cta-sheen"\) end\("done"\);/);
  assert.match(intro, /else if \(e\.animationName === "land-2"\) setTimeout\(\(\) => end\("done"\), 900\);/);
  // short phones: the name sits on the foot's side, clear of the screen's bezel (check.cjs: 8 px at 320 x 640)
  assert.match(block(css, "@media (max-width: 759px) and (max-height: 700px) {"), /\.name \{ margin-bottom: var\(--s3\); \}/);
  // 404: "Not found" at the end of the bar
  assert.match(css, /\.nf-bar \.micro-end \{ grid-column: 3; \}/);
});

// The hub's Portfolio plate is repainted art (owner, 2026-12-13); nothing the site serves may call it a hidden extra,
// in a comment, a file name or copy.
test("no easter-egg wording in any file name or file under public/", () => {
  for (const f of files) {
    assert.doesNotMatch(f, /easter|egg/i, f);
    if (TEXT.test(posix.basename(f))) assert.doesNotMatch(read(`public/${f}`), /easter[\s_-]*eggs?/i, f);
  }
});

// The RevLens plate ended part way through a row of text (the ship-time re-crop ends above that row; the comp's
// check.cjs plateEdges decodes every plate and finds no text at any edge). Pinned so the cut plate cannot come back.
test("the RevLens plates are the re-cropped ones (no cut row of text at the bottom edge)", () => {
  const sha = (f) => createHash("sha256").update(readFileSync(join(PUBLIC, f))).digest("hex");
  assert.ok(files.includes("img/reel-revlens-960.avif") && files.includes("img/reel-revlens-960.webp"), "RevLens plates ship");
  assert.equal(sha("img/reel-revlens-960.avif"), REVLENS_960.avif);
  assert.equal(sha("img/reel-revlens-960.webp"), REVLENS_960.webp);
});

test("every asset index.html and 404.html ask for exists, and so does every url() in their stylesheets", () => {
  for (const [name, page] of [["index.html", html], ["404.html", notFound]]) {
    const refs = localRefs(page);
    assert.ok(refs.length > 5, name);
    for (const u of refs) {
      // 404.html is served at any path, so its URLs must be absolute
      if (name === "404.html") assert.match(u, /^\//, `404.html: relative URL ${u}`);
      const p = (u.startsWith("/") ? u.slice(1) : u).split(/[?#]/)[0];
      assert.ok(existsSync(join(PUBLIC, p)), `${name}: ${u}`);
      if (p.endsWith(".css")) {
        for (const m of read(`public/${p}`).matchAll(/url\("([^"]+)"\)/g)) {
          const target = m[1].startsWith("/") ? m[1].slice(1) : posix.normalize(posix.join(posix.dirname(p), m[1]));
          assert.ok(existsSync(join(PUBLIC, target)), `${p}: ${m[1]}`);
        }
      }
    }
  }
});

// Ship review fix 5: /assets/* is cached for an hour and the pages are not, so an unversioned stylesheet or script
// that changes under the same URL pairs the new page with the old file for up to an hour after a deploy (the b3 markup
// with the b2 stylesheet is a broken hero). Every /assets/ URL a page asks for carries ?v=<its content hash>; edit a
// file and this test names the new URL.
test("every /assets/ script and stylesheet the pages ask for is versioned by its content", () => {
  for (const [name, page] of [["index.html", html], ["404.html", notFound]]) {
    const refs = localRefs(page).filter((u) => /^\/assets\/.+\.(css|js)(\?|$)/.test(u));
    assert.ok(refs.length > 0, name);
    for (const u of refs) {
      const f = u.slice(1).split("?")[0];
      assert.equal(u, asset(f), `${name}: ${u} should be ${asset(f)}`);
    }
  }
});

// Ship review fix 1: real browser views are shorter than the reference sizes (a 16:9 laptop, a phone with its bars
// showing), and the name lay on the Portfolio screen at most of them. The screen is sized in --u, which shrinks with
// the view's height in every layout (the comp's check.cjs measures the gaps at 16 such sizes in a browser).
test("the hero's Portfolio screen is sized by the view's height as well as its width (--u)", () => {
  assert.match(css, /--vh: 1vh;/);
  assert.match(css, /@supports \(height: 1svh\) \{ :root \{ --vh: 1svh; \} \}/);
  const scr = css.match(/\n\.scr-p \{[^}]*\}/)[0];
  assert.match(scr, /left: calc\(36% \+ 64 \* \(1vw - var\(--u\)\)\);/);
  assert.match(scr, /width: calc\(64 \* var\(--u\)\);/);
  assert.match(css, /\n\.rig \{ transform-origin: calc\(36% \+ 64vw - 33 \* var\(--u\)\) calc\(21% \+ 10\.3 \* var\(--u\)\) 0; \}/);
  assert.match(block(css, "@media (min-width: 1200px) {"), /--u: clamp\(0\.4vw, calc\(\(79 \* var\(--vh\) - 14\.28vw - 75px\) \/ 22\.17\), 1vw\);/);
  const phones = block(css, "/* ---------- Narrow screens ---------- */\n@media (max-width: 759px) {");
  assert.match(phones, /--u: clamp\(2\.4px, calc\(\(62 \* var\(--vh\) - 61px - var\(--foot-h\)\) \/ 100\.29\), 1vw\);/);
  assert.match(phones, /width: calc\(170 \* var\(--u\)\);/);
  assert.match(phones, /\.name \{ display: block; font-size: calc\(22\.6 \* var\(--u\)\);/);
  const short = block(css, "@media (max-width: 759px) and (max-height: 700px) {");
  // The screen's top edge rises to the right, so on wider short phones it met the CTA's right end (414 x 640: 3.6 px):
  // its floor grows with the width, keeping the CTA 8 px or more clear (measured in the browser checks).
  assert.match(short, /--scr-top: max\(33 \* var\(--vh\), 134px \+ 22\.9vw\);/);
  assert.match(short, /\.scr-p \{ top: var\(--scr-top\); width: calc\(150 \* var\(--u\)\); \}/);
  assert.match(block(css, "@media (max-width: 379px) {"), /--foot-h: 92px;/);
});

// Shipped by allowlist (b2 quality review 6): public/ holds the site's files and nothing else. Every image, font and
// asset is asked for by a page, the stylesheet or a script; the only files nobody asks for are the licence notices.
test("no orphans: every file in img/, fonts/ and assets/ is referenced, and the pre-b2 files are gone", () => {
  const refs = new Set();
  const add = (u) => refs.add(u.replace(/^\//, "").split(/[?#]/)[0]);
  for (const page of [html, notFound]) localRefs(page).forEach(add);
  for (const m of css.matchAll(/url\("([^"]+)"\)/g)) add(m[1]);
  for (const f of files.filter((f) => f.endsWith(".js"))) {
    for (const m of read(`public/${f}`).matchAll(/["'](\/(?:img|fonts|assets)\/[^"']+)["']/g)) add(m[1]);
  }
  for (const r of refs) if (/^(img|fonts|assets)\//.test(r)) assert.ok(files.includes(r), `referenced but missing: ${r}`);
  const notices = new Set(["assets/ICONS-LICENSE.txt"]);
  for (const f of files.filter((f) => /^fonts\/.+-OFL\.txt$/.test(f))) {
    // a font licence ships only beside its font: fonts/Archivo-OFL.txt goes with fonts/archivo-*.woff2
    const family = posix.basename(f).replace(/-OFL\.txt$/, "").toLowerCase();
    assert.ok(files.some((w) => w.startsWith(`fonts/${family}-`) && w.endsWith(".woff2") && refs.has(w)), `${f}: no font of that family ships`);
    notices.add(f);
  }
  for (const f of files.filter((f) => /^(img|fonts|assets)\//.test(f))) {
    assert.ok(refs.has(f) || notices.has(f), `orphan in public/: ${f}`);
  }
  for (const gone of ["fonts/geist-latin.woff2", "fonts/Geist-OFL.txt", "fonts/instrument-serif-italic-latin.woff2",
    "fonts/InstrumentSerif-OFL.txt", "img/grain.png", "img/hero-terminal-780.avif", "img/hero-terminal-780.webp"]) {
    assert.ok(!files.includes(gone), `${gone} still ships`);
  }
  // and nothing in the site still asks for them (comments in the stylesheet may tell the history)
  const code = [html, notFound, css.replace(/\/\*[\s\S]*?\*\//g, ""), js, tour, intro].join("\n");
  assert.doesNotMatch(code, /Geist|Instrument Serif|grain\.png|set-grain|hero-terminal/);
});

test("the page's scripts: intro.js blocking in <head> before the stylesheet, then chapters.js and tour.js deferred", () => {
  // intro.js sets html[data-intro] and html[data-ambient] before the first paint, so it is the one script that does
  // not defer; it is small and does no layout work.
  const scripts = [...html.matchAll(/<script ([^>]*)><\/script>/g)].map((m) => m[1]);
  assert.deepEqual(scripts, [`src="${asset("assets/intro.js")}"`, `src="${asset("assets/chapters.js")}" defer`,
    `src="${asset("assets/tour.js")}" defer`]);
  const head = html.slice(0, html.indexOf("</head>"));
  assert.ok(head.indexOf(`<script src="${asset("assets/intro.js")}">`) >= 0, "intro.js sits in <head>");
  assert.ok(head.indexOf(`<link rel="stylesheet" href="${asset("assets/chapters.css")}">`) >= 0, "the stylesheet sits in <head>");
  assert.ok(head.indexOf(`<script src="${asset("assets/intro.js")}">`) < head.indexOf(`<link rel="stylesheet" href="${asset("assets/chapters.css")}">`),
    "intro.js runs before the stylesheet so the first frame already has its state");
  assert.deepEqual([...notFound.matchAll(/<script ([^>]*)><\/script>/g)].map((m) => m[1]), [`src="${asset("assets/404.js")}" defer`]);
  // the Kinetic files are gone
  for (const f of ["assets/hub.js", "assets/hub.css", "assets/tab-icon.js", "fonts/jetbrains-mono-latin.woff2"]) {
    assert.ok(!files.includes(f), f);
  }
});

test("the opening tour: once a session, only from the top, never with reduced motion, rAF-driven, Skip and Esc", () => {
  // once per browser session, with a fallback when storage throws
  assert.match(tour, /sessionStorage\.getItem\(KEY\)/);
  assert.match(tour, /sessionStorage\.setItem\(KEY, "1"\)/);
  assert.match(tour, /catch \{/);
  // never with reduced motion, and stops if it turns on mid-tour
  assert.match(tour, /matchMedia\("\(prefers-reduced-motion: reduce\)"\)/);
  assert.match(tour, /reduce\.addEventListener\("change"/);
  // only from the top: no hash, no restored scroll, at scrollY 0
  assert.match(tour, /location\.hash/);
  assert.match(tour, /back_forward/);
  assert.match(tour, /window\.scrollY/);
  // driven by requestAnimationFrame and scrollTo, never CSS smooth scrolling or timers that step the scroll
  assert.match(tour, /requestAnimationFrame\(tick\)/);
  assert.match(tour, /window\.scrollTo\(0, /);
  assert.doesNotMatch(tour, /behavior: "smooth"|setInterval/);
  // CSS smooth scrolling would animate every scrollTo the tour makes, so it is off while the tour moves the page
  assert.match(css, /html\[data-tour="running"\], html\[data-tour="skipping"\] \{ scroll-behavior: auto; \}/);
  // the visitor's input hands control back; Esc and the Skip button stop it and return to the top
  for (const ev of ["wheel", "touchstart", "touchmove", "pointerdown", "keydown", "focusin", "visibilitychange", "resize"]) {
    assert.match(tour, new RegExp(`"${ev}"`), ev);
  }
  assert.match(tour, /"Escape"/);
  assert.match(tour, /WCAG 2\.2\.2/);
  // state for tests
  for (const s of ["pending", "running", "skipping", "done", "skipped", "cancelled", "off"]) {
    assert.match(tour, new RegExp(`"${s}"`), s);
  }
  assert.match(tour, /root\.dataset\.tour = /);
  // the Skip button is built from DOM nodes, named by its text, and never takes focus by itself
  assert.match(tour, /createElement\("button"\)/);
  // Its name is always "Skip tour". Below 1100px only "Skip" shows ("tour" is visually hidden, still in the name, so
  // the visible label is part of the name, WCAG 2.5.3): the narrower control clears chapter text at its holds
  // (ship-b skip-overlap probe).
  // holds are fitted so no line of text or link sits under the control (line boxes from Range rects): the page is
  // nudged, or the control moves to a free slot, once per glide
  assert.match(tour, /frame: statementFrame,/);
  assert.match(tour, /const r = fit\(f\);/);
  assert.match(tour, /range\.getClientRects\(\)/);
  assert.match(tour, /textContent = "Skip"/);
  assert.match(tour, /textContent = " tour"/);
  assert.match(block(css, "@media (max-width: 1099px) {\n  .tour-word {"), /clip-path: inset\(50%\);/);
  assert.doesNotMatch(tour, /innerHTML|insertAdjacentHTML|outerHTML/);
  assert.doesNotMatch(tour.replace(/[^\n]*preventScroll[^\n]*/g, ""), /\.focus\(/, "focus moves only with preventScroll");
  assert.doesNotMatch(tour, /aria-live|role="alert"|setAttribute\("role"/);
  // a 44px target, on a solid ground so it reads over every section
  const skip = block(css, ".tour-skip {");
  assert.match(skip, /position: fixed;/);
  assert.match(skip, /min-height: 44px;/);
  assert.match(skip, /background: var\(--ink\);/);
});

// Review fixes (2026-12-11); the browser suite (ship-b tour.cjs) checks the behaviour, these keep the shape.
test("the tour: Skip finds a free spot, one glide to the statement, Tab and bfcache rules", () => {
  // The control is placed by tour.js in a free slot of the right edge (short, landscape and zoomed views have no safe
  // fixed spot); CSS gives the starting spot until then.
  assert.match(tour, /style\.setProperty\("--skip-top", /);
  assert.match(block(css, ".tour-skip {"), /top: var\(--skip-top, calc\(50% - 22px\)\);/);
  // no stop that the page slows to and leaves at once: the statement is reached in one glide
  assert.doesNotMatch(tour, /hold: 0 \}/);
  assert.doesNotMatch(tour, /\{ to: lit\(/);
  // Tab: only a forward Tab onto the Skip control keeps the tour; Shift+Tab and every other Tab hand control back
  assert.match(tour, /e\.shiftKey/);
  // leaving the page (bfcache included) ends the tour, so a history return never resumes it
  assert.match(tour, /"pagehide"/);
  // focus that was on the control rests on the hero only after a return home; after a take-over in place it rests on
  // the section in view, so the next Tab does not send the visitor back to the top
  assert.match(tour, /final === "done" \|\| final === "skipped" \? hero : inView\(\)/);
  // the start beat follows the entrance signal; the fallback is only for a signal that never comes, and it does not
  // stop listening for a late one (motion review: a 4 s fallback started the tour before a slow entrance settled)
  assert.match(tour, /startTimer = setTimeout\(begin, 10000\);/);
  assert.doesNotMatch(tour, /setTimeout\(\(\) => \{ mo\.disconnect\(\); begin\(\); \}/);
});

// Updated for the v8 B2 ship. The pre-b2 test pinned "nothing linear, nothing loops" and the --spring token; the
// owner's 2026-12-12 request (PRODUCT.md: the hero must stay alive) brought the ambient loop, and round 2 replaced the
// overshooting spring with an exponential ease-out (the detector's bounce-easing finding).
test("motion: CSS animations only with motion allowed; the only loops are the three ambient ones, paused unless on", () => {
  const moving = [...css.matchAll(/@media (?:\([^)]*\) and )*\(prefers-reduced-motion: no-preference\)/g)].map((m) => block(css, m[0]));
  assert.ok(moving.length >= 1);
  let outside = css;
  for (const m of moving) outside = outside.replace(m, "");
  assert.doesNotMatch(outside, /animation:\s*(?!none)[a-z]/, "every CSS animation sits in a no-preference block");
  assert.doesNotMatch(outside, /scroll-behavior: smooth/);
  // The loops: orbit, glow and pan, each a closed path sampled at even points (so linear between the points is the
  // only linear timing), each under html[data-ambient], and all three paused unless it is "on" (idle, paused).
  const loops = [...css.matchAll(/^\s*(.+?) \{ animation: ([a-z-]+) (\d+)ms linear infinite; \}$/gm)].map((m) => [m[1], m[2]]);
  assert.deepEqual(loops.map((l) => l[1]).sort(), ["glow", "orbit", "pan"]);
  for (const [sel] of loops) {
    assert.match(sel, /^html\[data-ambient\] /, sel);
    assert.ok(css.includes(`html[data-ambient]:not([data-ambient="on"]) ${sel.replace("html[data-ambient] ", "")}`), `${sel} pauses unless on`);
  }
  assert.match(css, /\{ animation-play-state: paused; \}/);
  const code = css.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.equal([...code.matchAll(/infinite/g)].length, 3, "nothing else loops");
  // Linear timing: the three sampled loops, plus one opacity fade (b3 round 4, review fix 2): on phones RevLens leaves
  // the wide shot at an even pace, because with ease-in it held full and then left the frame as an empty panel.
  const linear = [...code.matchAll(/^.*\blinear\b(?!-gradient).*$/gm)].map((m) => m[0].trim());
  assert.equal(linear.length, 4, linear.join("\n"));
  assert.deepEqual(linear.filter((l) => !/ linear infinite; \}$/.test(l)), ['html[data-intro="running"] .scr-r { animation-timing-function: linear; }']);
  assert.match(block(css, "@media (max-width: 759px) and (prefers-reduced-motion: no-preference) {"), /\.scr-r \{ animation-timing-function: linear; \}/);
  assert.doesNotMatch(js + tour + intro, /\blinear\b(?!-gradient)/);
  assert.match(js, /prefers-reduced-motion: reduce/);
  assert.doesNotMatch(js + tour + intro, /commitStyles\(/);
  // ease-out entrances, ease-in exits, an exponential ease-out for the arrows; no curve overshoots (no bounce)
  assert.match(css, /--ease-out: cubic-bezier\(0\.16, 1, 0\.3, 1\);/);
  assert.match(css, /--ease-in: cubic-bezier\(0\.7, 0, 0\.84, 0\);/);
  assert.match(css, /--ease-out-expo: cubic-bezier\(0\.19, 1, 0\.22, 1\);/);
  assert.doesNotMatch(css, /--spring/);
  for (const m of css.matchAll(/cubic-bezier\(([^)]+)\)/g)) {
    const [, y1, , y2] = m[1].split(",").map(Number);
    assert.ok(y1 >= 0 && y1 <= 1 && y2 >= 0 && y2 <= 1, `overshooting curve: ${m[0]}`);
  }
});

// The intro and the ambient loop's control (v8 B2). Behaviour is checked in three engines by the comp's check.cjs;
// these keep the contracts that would break silently.
test("intro.js: once per tab with the tour, a Pause motion control that persists, idles off screen and hidden", () => {
  assert.ok(intro, "public/assets/intro.js ships");
  // shares the tour's once-per-tab flag, and never plays with reduced motion, a #hash or a back/forward visit
  assert.match(intro, /const KEY = "hub-tour";/);
  assert.match(intro, /sessionStorage\.getItem\(KEY\) === "1"/);
  assert.match(intro, /sessionStorage\.setItem\(KEY, "1"\)/);
  assert.match(intro, /matchMedia\("\(prefers-reduced-motion: reduce\)"\)/);
  assert.match(intro, /location\.hash/);
  assert.match(intro, /back_forward/);
  for (const s of ["running", "done", "skipped", "off"]) assert.match(intro, new RegExp(`"${s}"`), s);
  // any input ends it at its rest frame; the Skip control ends it too
  for (const ev of ["wheel", "touchstart", "pointerdown", "keydown", "scroll"]) assert.match(intro, new RegExp(`"${ev}"`), ev);
  assert.match(intro, /"hub:intro-skip"/);
  assert.match(tour, /"hub:intro-skip"/);
  // the set waits for its pictures, at most 1.2 s, and never holds the links
  assert.match(intro, /const SET_WAIT = 1200;/);
  assert.match(intro, /\.decode\(\)/);
  // WCAG 2.2.2: a real button, built from DOM nodes, first in the top bar's end group, named for its action
  assert.match(intro, /const MOTION = "hub-motion";/);
  assert.match(intro, /localStorage\.getItem\(MOTION\) === "paused"/);
  assert.match(intro, /localStorage\.setItem\(MOTION, paused \? "paused" : "playing"\)/);
  assert.match(intro, /createElement\("button"\)/);
  assert.match(intro, /b\.type = "button";/);
  assert.match(intro, /className = "motion-toggle"/);
  assert.match(intro, /"Pause motion"/);
  assert.match(intro, /"Play motion"/);
  assert.match(intro, /slot\.prepend\(toggle\)/);
  assert.match(html, /<div class="bar-end">/);
  // a label that changes with the state carries no aria-pressed (WAI-ARIA APG, Button pattern)
  assert.doesNotMatch(intro, /setAttribute\("aria-pressed"|ariaPressed/);
  // hidden with reduced motion; the loop state: on, idle (tab hidden, hero off screen), paused
  assert.match(intro, /toggle\.hidden = reduce\.matches/);
  assert.match(intro, /root\.dataset\.ambient = paused \? "paused" : document\.hidden \|\| !heroOn \? "idle" : "on"/);
  assert.match(intro, /"visibilitychange"/);
  assert.match(intro, /IntersectionObserver/);
  // a stored pause also skips the intro (and so the tour)
  assert.match(intro, /if \(seen \|\| paused \|\| reduce\.matches/);
  // the control's styles: at least 24px, hidden when [hidden], every statement word lit while paused
  assert.match(block(css, ".motion-toggle {"), /min-height: (2[4-9]|[3-9]\d)px;|height: (2[4-9]|[3-9]\d)px;/);
  assert.match(css, /\.motion-toggle\[hidden\] \{ display: none; \}/);
  assert.match(css, /html\[data-ambient="paused"\] \.wd \{ opacity: 1; filter: none; \}/);
  // unlit statement words keep 3:1 (opacity floor 0.4) with at most 1px of blur
  assert.match(css, /\.wd \{ opacity: calc\(0\.4 \+ 0\.6 \* var\(--w, 1\)\); filter: blur\(calc\(\(1 - var\(--w, 1\)\) \* 1px\)\); \}/);
  assert.doesNotMatch(intro, /innerHTML|insertAdjacentHTML|outerHTML/);
});

test("without JS: the statement is plain text, the clock reads India, chapters are not hidden", () => {
  assert.match(html, /<h2 class="statement" data-statement>Start with the portfolio, where the resume lives\. [^<]+<\/h2>/);
  assert.match(html, /<time class="clock" data-clock>India<\/time>/);
  // the reveal clip only applies once chapters.js has said motion is on
  assert.doesNotMatch(css.replace(/html\[data-motion="on"\][^{]*\{[^}]*\}/g, ""), /:not\(\[data-in\]\)/);
});

test("the 404 page lives in the Chapters world and shows the requested path as text on a fixed host", () => {
  const js404 = read("public/assets/404.js");
  assert.ok(notFound.includes(`<link rel="stylesheet" href="${asset("assets/chapters.css")}">`), "404.html uses the same stylesheet");
  assert.match(notFound, /<meta name="robots" content="noindex">/);
  assert.match(notFound, /data-path>\/404</);
  assert.match(notFound, /<a class="cta" href="https:\/\/portfolio\.abhinesh\.codes\/" data-try>/);
  const nav = notFound.match(/<nav class="also nf-also"[^>]*>([\s\S]*?)<\/nav>/)[1];
  assert.deepEqual([...nav.matchAll(/href="([^"]+)"/g)].map((m) => m[1]), ["/", ...SITES, RESUME]);
  assert.match(js404, /replace\(\/\^\\\/\+\/, ""\)/);
  assert.match(js404, /"https:\/\/portfolio\.abhinesh\.codes" \+ tail/);
  assert.doesNotMatch(js404, /innerHTML|insertAdjacentHTML|outerHTML|new URL/);
  // the big path is decorative (aria-hidden), so the h1 says the path too, as text, for everyone
  assert.match(notFound, /<h1 class="nf-title">Nothing lives at <span class="nf-said" data-path-said>this address<\/span> on abhinesh\.codes\.<\/h1>/);
  assert.match(notFound, /<p class="nf-path" aria-hidden="true" data-path>\/404<\/p>/);
  assert.match(js404, /said\.textContent = tail/);
  // Updated for the v8 B2 ship (round 3): the host and the arrow share a nowrap span, so the arrow stays on the host's
  // last line at 390 and 320 instead of wrapping alone.
  assert.match(notFound, /<span class="cta-label">Try the same path on <span class="cta-end"><span class="cta-host">portfolio\.abhinesh\.codes<\/span><svg class="arrow" [^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/svg><\/span><\/span>/);
  assert.match(block(css, ".cta-end {"), /white-space: nowrap;/);
  assert.match(js404, /createElement\("wbr"\)/);
  assert.match(js404, /createTextNode\(/);
  assert.match(block(css, ".nf-path {"), /overflow-wrap: anywhere;/);
  // the page grid's one column is minmax(0, 1fr): an auto column grew to the nowrap close mark and scrolled the 404
  // page sideways at 390 and 320 (ship-b browser check)
  assert.match(block(css, ".nf-page {"), /grid-template-columns: minmax\(0, 1fr\);/);
});

// Updated for the v8 B2 ship: the pre-b2 test pinned Geist and Instrument Serif Italic. Round 2 replaced them with
// Archivo (variable, wght 400-500) and Gloock (upright), the detector's overused-font and italic-serif-display findings.
test("fonts are Archivo and Gloock, self-hosted WOFF2 with their licences; icons, robots and sitemap exist", () => {
  const FONTS = { Archivo: "fonts/archivo-latin.woff2", Gloock: "fonts/gloock-latin.woff2" };
  for (const f of [...Object.values(FONTS), "fonts/Archivo-OFL.txt", "fonts/Gloock-OFL.txt", "icon.svg",
    "apple-touch-icon.png", "favicon-32.png", "robots.txt", "sitemap.xml", "assets/ICONS-LICENSE.txt"]) {
    assert.ok(files.includes(f), f);
  }
  assert.deepEqual(files.filter((f) => f.startsWith("fonts/")).sort(),
    ["fonts/Archivo-OFL.txt", "fonts/Gloock-OFL.txt", "fonts/archivo-latin.woff2", "fonts/gloock-latin.woff2"]);
  for (const [family, f] of Object.entries(FONTS)) {
    // real WOFF2 files (signature wOF2), small enough to preload
    const b = readFileSync(join(PUBLIC, f));
    assert.equal(b.subarray(0, 4).toString("latin1"), "wOF2", f);
    assert.ok(b.length > 8000 && b.length < 40 * 1024, `${f}: ${b.length} bytes`);
    const face = block(css, `@font-face {\n  font-family: "${family}";`);
    assert.match(face, new RegExp(`src: url\\("/${f.replace(/[.]/g, "\\.")}"\\) format\\("woff2"\\);`), family);
    assert.match(face, /font-display: swap;/, family);
    // the SIL Open Font License, naming the family it covers
    const ofl = read(`public/fonts/${family}-OFL.txt`);
    assert.match(ofl, /SIL OPEN FONT LICENSE Version 1\.1/, `${family}-OFL.txt`);
    assert.match(ofl, new RegExp(family), `${family}-OFL.txt names ${family}`);
  }
  assert.match(block(css, `@font-face {\n  font-family: "Archivo";`), /font-weight: 400 500;/);
  // metric-matched local fallbacks keep the swap from moving text; no font comes from another origin
  assert.match(css, /--sans: "Archivo", "Archivo Fallback", Arial, /);
  assert.match(css, /--serif: "Gloock", "Gloock Fallback", Georgia, serif;/);
  assert.equal([...css.matchAll(/font-family: "Archivo Fallback";/g)].length, 4);
  assert.match(css, /font-family: "Gloock Fallback";\n  src: local\("Georgia Bold"\), local\("Georgia-Bold"\);/);
  assert.doesNotMatch(css, /url\("https?:/);
  // the accent voice is upright: no italic anywhere
  assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ""), /font-style: italic/);
  for (const page of [html, notFound]) {
    assert.match(page, /<link rel="icon" href="\/icon\.svg" type="image\/svg\+xml">/);
    assert.match(page, /<link rel="icon" href="\/favicon-32\.png" type="image\/png" sizes="32x32">/);
    assert.match(page, /<link rel="apple-touch-icon" href="\/apple-touch-icon\.png">/);
    for (const f of Object.values(FONTS)) {
      assert.ok(page.includes(`<link rel="preload" href="/${f}" as="font" type="font/woff2" crossorigin>`), f);
    }
  }
  // the favicon and touch icon are real images: PNG signature plus a sane size
  for (const f of ["favicon-32.png", "apple-touch-icon.png"]) {
    const b = readFileSync(join(PUBLIC, f));
    assert.equal(b.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", f);
    assert.ok(b.length > 200 && b.length < 50000, f);
  }
  assert.match(read("public/icon.svg"), /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
});

test("the Chapters palette lives in :root, and theme-color matches the ground", () => {
  const root = css.match(/:root \{[\s\S]*?\n\}/)[0];
  for (const [token, hex] of [["--ink", "#0a0a0a"], ["--ink-2", "#151513"], ["--line", "#2b2a28"], ["--paper", "#f2f0eb"],
    ["--paper-2", "#d6d3cc"], ["--muted", "#a9a59e"], ["--accent", "#ff5a1f"], ["--accent-hi", "#ff7b4a"],
    ["--on-accent", "#0a0a0a"]]) {
    assert.match(root, new RegExp(`${token}: ${hex};`), token);
  }
  for (const page of [html, notFound]) assert.match(page, /<meta name="theme-color" content="#0a0a0a">/);
  assert.match(css, /::selection \{ background: var\(--accent\); color: var\(--on-accent\); \}/);
  assert.match(css, /:focus-visible \{ outline: 2px solid var\(--accent\);/);
});

test("icons: every inline SVG is decorative and the arrow's licence ships", () => {
  for (const page of [html, notFound]) {
    for (const [svg] of page.matchAll(/<svg[^>]*>/g)) {
      assert.match(svg, /aria-hidden="true"|focusable="false"/, svg);
    }
  }
  const notice = read("public/assets/ICONS-LICENSE.txt");
  assert.ok(html.includes('<path d="M7 17 17 7M9 7h8v8"/>'));
  assert.match(notice, /Lucide[^\n]*arrow-up-right/);
  assert.match(notice, /ISC License\n\nCopyright \(c\) 2026 Lucide Icons and Contributors/);
  assert.match(notice, /The MIT License \(MIT\)[^\n]*\n\nCopyright \(c\) 2013-present Cole Bemis/);
  assert.doesNotMatch(notice, /Simple Icons|pause and play/, "no notice for icons the page no longer ships");
});

// Updated for the v8 B2 ship: the pre-b2 test pinned the terminal-card plate. The owner, 2026-12-12: "change the image
// it looks bad"; 2026-12-13: HELLO from the contributions on the hub's plate, and a smiley on phones, which see only
// the plate's left half. Still no name in the plate (the old first-screen plate doubled the giant name).
test("the Portfolio plate: <picture> art direction, the smiley plate under 760px and HELLO from 760px, no name", () => {
  assert.doesNotMatch(html, /hero-portfolio-|hero-terminal-/);
  const glass = html.match(/<div class="scr scr-p bezel">\s*<div class="glass">([\s\S]*?)<\/picture>/);
  assert.ok(glass, "the Portfolio screen's glass holds a <picture>");
  const sources = [...glass[1].matchAll(/<source ([^>]+)>/g)].map((m) => m[1]);
  const attr = (s, a) => (s.match(new RegExp(`\\s?${a}="([^"]+)"`)) || [])[1];
  const widths = (s) => attr(s, "srcset").split(",").map((c) => c.trim().split(/\s+/));
  // phones first (the first matching <source> wins): AVIF then WebP, the smiley plate "reel-portfolio-m"
  assert.equal(sources.length, 3);
  for (const [i, type] of [[0, "avif"], [1, "webp"]]) {
    assert.equal(attr(sources[i], "media"), "(max-width: 759px)", `source ${i}`);
    assert.equal(attr(sources[i], "type"), `image/${type}`, `source ${i}`);
    assert.deepEqual(widths(sources[i]), [840, 1240, 1860, 2480].map((w) => [`/img/reel-portfolio-m-${w}.${type}`, `${w}w`]));
  }
  // then the HELLO plate for every wider view, AVIF in a <source> and WebP on the <img>
  assert.equal(attr(sources[2], "media"), undefined);
  assert.equal(attr(sources[2], "type"), "image/avif");
  assert.deepEqual(widths(sources[2]), [840, 1240, 2480].map((w) => [`/img/reel-portfolio-${w}.avif`, `${w}w`]));
  const img = glass[1].match(/<img ([^>]+)>/)[1];
  assert.equal(attr(img, "src"), "/img/reel-portfolio-1240.webp");
  assert.deepEqual(widths(img), [840, 1240, 2480].map((w) => [`/img/reel-portfolio-${w}.webp`, `${w}w`]));
  assert.match(img, / width="1240" height="399" alt="" fetchpriority="high"/);
  // the hero's first frame stays light: all 14 plate files exist and each is under 40 KB
  const plate = files.filter((f) => /^img\/reel-portfolio-/.test(f));
  assert.equal(plate.length, 14);
  for (const f of plate) assert.ok(statSync(join(PUBLIC, f)).size < 40 * 1024, f);
  // the stylesheet's phone layout switches at the same 760px breakpoint as the plates
  assert.match(css, /@media \(max-width: 759px\)/);
});

test("payload: the page's JavaScript stays under 30 KB gzip", () => {
  const size = ["public/assets/intro.js", "public/assets/chapters.js", "public/assets/tour.js"]
    .map((f) => gzipSync(readFileSync(join(ROOT, f)), { level: 9 }).length)
    .reduce((a, b) => a + b, 0);
  assert.ok(size < 30 * 1024, `${size} bytes gzip`);
});

test("wrangler serves the folder as static assets with the 404 page", () => {
  const cfg = JSON.parse(read("wrangler.jsonc").replace(/^\s*\/\/.*$/gm, ""));
  assert.equal(cfg.assets.directory, "./public");
  assert.equal(cfg.assets.not_found_handling, "404-page");
  assert.equal(cfg.main, undefined, "no Worker script: static asset requests are free and unlimited");
  // the apex is attached only at switch-over; until then a deploy must not try to claim it
  for (const r of cfg.routes ?? []) assert.deepEqual(r, { pattern: "abhinesh.codes", custom_domain: true });
});
