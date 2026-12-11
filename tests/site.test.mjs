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
const read = (f) => readFileSync(join(ROOT, f), "utf8");
// A missing file reads as "" here, so each test that needs it fails on its own with a clear message.
const maybe = (f) => (existsSync(join(ROOT, f)) ? read(f) : "");
const html = read("public/index.html");
const notFound = read("public/404.html");
const css = maybe("public/assets/chapters.css");
const js = maybe("public/assets/chapters.js");
const tour = maybe("public/assets/tour.js");
const headers = read("public/_headers");
const redirects = read("public/_redirects");

const PORTFOLIO = "https://portfolio.abhinesh.codes";
const SITES = ["https://portfolio.abhinesh.codes/", "https://revlens.abhinesh.codes/", "https://lumiback.abhinesh.codes/",
  "https://execflow.abhinesh.codes/"];
const RESUME = "https://portfolio.abhinesh.codes/resume.html";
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
  // The one hashed inline style is icon.svg's own <style> block. The Chapters page no longer ships tab-icon.js (which
  // copied it into the page), so the hash is unused; it still has to match the file it names.
  const svgStyle = read("public/icon.svg").match(/<style>([\s\S]*?)<\/style>/)[1];
  const hash = createHash("sha256").update(svgStyle).digest("base64");
  assert.ok(csp.includes(`style-src 'self' 'sha256-${hash}'`), `icon.svg style hash sha256-${hash}`);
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
  assert.match(design, /Instrument Serif/);
});

test("every asset index.html and 404.html ask for exists, and so does every url() in their stylesheets", () => {
  for (const [name, page] of [["index.html", html], ["404.html", notFound]]) {
    const refs = localRefs(page);
    assert.ok(refs.length > 5, name);
    for (const u of refs) {
      // 404.html is served at any path, so its URLs must be absolute
      if (name === "404.html") assert.match(u, /^\//, `404.html: relative URL ${u}`);
      const p = u.startsWith("/") ? u.slice(1) : u;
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

test("the page's scripts: external, deferred, chapters.js then tour.js", () => {
  const scripts = [...html.matchAll(/<script ([^>]*)><\/script>/g)].map((m) => m[1]);
  assert.deepEqual(scripts, ['src="/assets/chapters.js" defer', 'src="/assets/tour.js" defer']);
  assert.deepEqual([...notFound.matchAll(/<script ([^>]*)><\/script>/g)].map((m) => m[1]), ['src="/assets/404.js" defer']);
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

test("motion: CSS animations only with motion allowed, nothing linear, nothing loops, the owner's curves", () => {
  const moving = [...css.matchAll(/@media (?:\([^)]*\) and )?\(prefers-reduced-motion: no-preference\)/g)].map((m) => block(css, m[0]));
  assert.ok(moving.length >= 1);
  let outside = css;
  for (const m of moving) outside = outside.replace(m, "");
  assert.doesNotMatch(outside, /animation:\s*(?!none)[a-z]/, "every CSS animation sits in a no-preference block");
  assert.doesNotMatch(outside, /scroll-behavior: smooth/);
  assert.doesNotMatch(css + js + tour, /\blinear\b(?!-gradient)/, "no linear easing");
  assert.doesNotMatch(css, /infinite/, "nothing on the page loops");
  assert.match(js, /prefers-reduced-motion: reduce/);
  assert.doesNotMatch(js + tour, /commitStyles\(/);
  // ease-out entrances, ease-in exits, a spring with a slight overshoot for the interface
  assert.match(css, /--ease-out: cubic-bezier\(0\.16, 1, 0\.3, 1\);/);
  assert.match(css, /--ease-in: cubic-bezier\(0\.7, 0, 0\.84, 0\);/);
  assert.match(css, /--spring: cubic-bezier\(0\.34, 1\.56, 0\.64, 1\);/);
});

test("without JS: the statement is plain text, the clock reads India, chapters are not hidden", () => {
  assert.match(html, /<h2 class="statement" data-statement>Start with the portfolio, where the resume lives\. [^<]+<\/h2>/);
  assert.match(html, /<time class="clock" data-clock>India<\/time>/);
  // the reveal clip only applies once chapters.js has said motion is on
  assert.doesNotMatch(css.replace(/html\[data-motion="on"\][^{]*\{[^}]*\}/g, ""), /:not\(\[data-in\]\)/);
});

test("the 404 page lives in the Chapters world and shows the requested path as text on a fixed host", () => {
  const js404 = read("public/assets/404.js");
  assert.match(notFound, /<link rel="stylesheet" href="\/assets\/chapters\.css">/);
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
  assert.match(notFound, /<span class="cta-label">Try the same path on <span class="cta-host">portfolio\.abhinesh\.codes<\/span><\/span>/);
  assert.match(js404, /createElement\("wbr"\)/);
  assert.match(js404, /createTextNode\(/);
  assert.match(block(css, ".nf-path {"), /overflow-wrap: anywhere;/);
  // the page grid's one column is minmax(0, 1fr): an auto column grew to the nowrap close mark and scrolled the 404
  // page sideways at 390 and 320 (ship-b browser check)
  assert.match(block(css, ".nf-page {"), /grid-template-columns: minmax\(0, 1fr\);/);
});

test("fonts are self-hosted with their licences; icons, robots and sitemap exist", () => {
  for (const f of ["fonts/geist-latin.woff2", "fonts/instrument-serif-italic-latin.woff2", "fonts/Geist-OFL.txt",
    "fonts/InstrumentSerif-OFL.txt", "icon.svg", "apple-touch-icon.png", "favicon-32.png", "robots.txt", "sitemap.xml",
    "assets/ICONS-LICENSE.txt"]) {
    assert.ok(files.includes(f), f);
  }
  assert.match(css, /src: url\("\/fonts\/geist-latin\.woff2"\) format\("woff2"\);/);
  assert.match(css, /src: url\("\/fonts\/instrument-serif-italic-latin\.woff2"\) format\("woff2"\);/);
  for (const page of [html, notFound]) {
    assert.match(page, /<link rel="icon" href="\/icon\.svg" type="image\/svg\+xml">/);
    assert.match(page, /<link rel="icon" href="\/favicon-32\.png" type="image\/png" sizes="32x32">/);
    assert.match(page, /<link rel="apple-touch-icon" href="\/apple-touch-icon\.png">/);
    assert.match(page, /<link rel="preload" href="\/fonts\/geist-latin\.woff2" as="font" type="font\/woff2" crossorigin>/);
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

test("the hero plate shows no name: it is the portfolio's terminal card, not its name block", () => {
  // The old plate (the portfolio's first screen) carried its own large "Abhinesh Gangwar." heading, which showed
  // behind the giant name and doubled it on phones.
  assert.doesNotMatch(html, /hero-portfolio-/);
  assert.match(html, /<img src="\/img\/hero-terminal-780\.webp" width="780" height="488" alt="" fetchpriority="high"/);
  for (const f of ["img/hero-terminal-780.avif", "img/hero-terminal-780.webp"]) {
    assert.ok(statSync(join(PUBLIC, f)).size < 200 * 1024, f);
  }
});

test("payload: the page's JavaScript stays under 30 KB gzip", () => {
  const size = ["public/assets/chapters.js", "public/assets/tour.js"]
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
