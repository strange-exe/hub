// node --test: guards the parts of the hub that break silently (old links, CSP, the no-JS page, the opening tour's
// rules, payload). Browser checks (layout, axe, the tour in three engines) live outside the repo; see README.md.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, statSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { execFileSync } from "node:child_process";
import vm from "node:vm";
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
const themeJs = maybe("public/assets/theme.js");
const light = maybe("public/assets/theme-light.css");
const countJs = maybe("public/assets/count.js");
const headers = read("public/_headers");
const redirects = read("public/_redirects");

const PORTFOLIO = "https://portfolio.abhinesh.codes";
// The portfolio is the hero's primary action; the chapters below are the projects. The owner, 2026-12-26: "replace
// this section with the new prepgap project" (chapter 01 was the Portfolio). The hero's Also row keeps the three
// projects that have a screen in the hero set.
const HOME = "https://portfolio.abhinesh.codes/";
const ALSO = ["https://revlens.abhinesh.codes/", "https://lumiback.abhinesh.codes/", "https://execflow.abhinesh.codes/"];
const CHAPTERS = ["https://prepgap.abhinesh.codes/", ...ALSO];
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
  // connect-src: the site itself, and the Portfolio's origin for count.js (the HELLO plate's count line)
  assert.match(csp, /connect-src 'self' https:\/\/portfolio\.abhinesh\.codes;/);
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

// The live count line (owner, 2026-12-18: "make it fetch latest count") reads the Portfolio's calendar.json. The CSP
// grows by that one origin in connect-src and by nothing else.
test("CSP: connect-src adds the Portfolio's origin and nothing else", () => {
  const rule = headers.split(/\n(?=\S)/).find((b) => b.startsWith("/*\n"));
  const csp = rule.match(/Content-Security-Policy: (.+)/)[1].trim();
  const dirs = csp.split(/;\s*/).map((d) => d.trim().split(/\s+/));
  assert.deepEqual(dirs.map((d) => d[0]), ["default-src", "script-src", "style-src", "img-src", "font-src", "connect-src",
    "manifest-src", "base-uri", "form-action", "frame-ancestors", "object-src"]);
  const get = (name) => dirs.find((d) => d[0] === name).slice(1);
  assert.deepEqual(get("connect-src"), ["'self'", PORTFOLIO], "an origin, no path and no wildcard");
  for (const [name, want] of [["default-src", ["'none'"]], ["img-src", ["'self'", "data:"]], ["font-src", ["'self'"]],
    ["manifest-src", ["'self'"]], ["base-uri", ["'none'"]], ["form-action", ["'none'"]], ["frame-ancestors", ["'none'"]],
    ["object-src", ["'none'"]]]) {
    assert.deepEqual(get(name), want, name);
  }
  // every remote source in the policy: the analytics beacon's two paths (script-src) and the Portfolio (connect-src)
  const remote = dirs.flatMap((d) => d.slice(1).map((s) => `${d[0]} ${s}`)).filter((s) => /\shttps?:/.test(s));
  assert.deepEqual(remote, ["script-src https://static.cloudflareinsights.com/beacon.min.js",
    "script-src https://static.cloudflareinsights.com/beacon.min.js/", `connect-src ${PORTFOLIO}`]);
  assert.doesNotMatch(csp, /\*/);
  // and the script asks for that origin only
  assert.ok(countJs, "public/assets/count.js ships");
  const urls = [...countJs.matchAll(/https?:\/\/[^\s"'`]+/g)].map((m) => m[0]);
  assert.deepEqual(urls, [`${PORTFOLIO}/calendar.json`]);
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

test("structure: Portfolio first and primary, then chapters PrepGap, Revlens AI, Lumiback, ExecFlow, and the Resume link", () => {
  const hrefs = [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1]);
  // the first link on the page is the orange CTA to the portfolio
  assert.equal(hrefs[0], HOME);
  assert.match(html, /<a class="cta" href="https:\/\/portfolio\.abhinesh\.codes\/">/);
  assert.equal([...html.matchAll(/class="cta"/g)].length, 1, "one primary action");
  // the hero's Also row: the three projects, then the resume
  const also = html.match(/<nav class="also"[^>]*>([\s\S]*?)<\/nav>/)[1];
  assert.deepEqual([...also.matchAll(/href="([^"]+)"/g)].map((m) => m[1]), [...ALSO, RESUME]);
  // one chapter per project, in the owner's order, each titled by a real link with its sentence as the description
  const chapters = [...html.matchAll(/<a class="ch-link" href="([^"]+)" aria-describedby="(d\d)">([^<]+)<\/a>/g)];
  assert.deepEqual(chapters.map((m) => m[1]), CHAPTERS);
  assert.deepEqual(chapters.map((m) => m[3]), ["PrepGap", "Revlens AI", "Lumiback", "ExecFlow"]);
  for (const m of chapters) assert.match(html, new RegExp(`<p class="ch-desc" id="${m[2]}">[^<]{40,}`), m[2]);
  // the portfolio is the hero's action, not a chapter
  assert.equal([...html.matchAll(/class="ch-link" href="https:\/\/portfolio\./g)].length, 0);
  // every site link appears in the no-JS HTML (the page is complete without JS)
  for (const s of [HOME, ...CHAPTERS, RESUME]) assert.ok(hrefs.includes(s), s);
});

// Chapter 01 shows a real detail of PrepGap: its landing page's example gap map (covered squares raised, missing ones
// empty), captured from the live site on 2026-12-26. The Portfolio's calendar band is gone with its chapter.
test("chapter 01 is PrepGap: its gap-map band at 2200 and 1100, AVIF then WebP, and no calendar files left", () => {
  const ch1 = html.match(/<article class="ch ch1" data-ch>([\s\S]*?)<\/article>/)[1];
  assert.match(ch1, /<a class="ch-link" href="https:\/\/prepgap\.abhinesh\.codes\/" aria-describedby="d1">PrepGap<\/a>/);
  assert.match(ch1, /<source type="image\/avif" srcset="\/img\/ch1-prepgap-gapmap-1100\.avif 1100w, \/img\/ch1-prepgap-gapmap-2200\.avif 2200w" sizes="100vw">/);
  assert.match(ch1, /<source type="image\/webp" srcset="\/img\/ch1-prepgap-gapmap-1100\.webp 1100w, \/img\/ch1-prepgap-gapmap-2200\.webp 2200w" sizes="100vw">/);
  assert.match(ch1, /<img src="\/img\/ch1-prepgap-gapmap-2200\.webp" width="2200" height="865" alt="" loading="lazy" decoding="async">/);
  assert.match(ch1, /Open prepgap\.abhinesh\.codes/);
  assert.equal(files.filter((f) => /calendar/.test(f)).length, 0, files.filter((f) => /calendar/.test(f)).join(" "));
  for (const f of ["ch1-prepgap-gapmap-1100.avif", "ch1-prepgap-gapmap-1100.webp", "ch1-prepgap-gapmap-2200.avif", "ch1-prepgap-gapmap-2200.webp"])
    assert.ok(files.includes(`img/${f}`), f);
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

// The light theme ship (owner, 2026-12-18): DESIGN.md describes the control, the wipe and the light tokens.
test("DESIGN.md describes the light theme, its control and the wipe", () => {
  const design = read("DESIGN.md");
  for (const now of [/theme\.js/, /theme-light\.css/, /Switch to light theme/, /Switch to dark theme/, /data-wipe/,
    /startViewTransition/, /#e6e3dd/, /#9c2f06/, /localStorage` `theme`/, /Daylight studio/]) {
    assert.match(design, now, `DESIGN.md does not describe the light theme: ${now}`);
  }
});

// The live count line (owner, 2026-12-18): DESIGN.md says where the figure comes from, that the plate no longer
// carries it, and what happens on a failure; README lists the script.
test("DESIGN.md and README describe the live count line", () => {
  const design = read("DESIGN.md");
  for (const now of [/count\.js/, /calendar\.json/, /portfolio\.abhinesh\.codes\/calendar\.json/, /fallback/i, /connect-src/,
    /\.plate-count/, /tabular/]) {
    assert.match(design, now, `DESIGN.md does not describe the count line: ${now}`);
  }
  assert.doesNotMatch(design, /the heading and the count line stay as captured/);
  assert.doesNotMatch(design, /its heading, the count line\s+and the grid\)/);
  // the figure is inline at the label's edge; the pan moves the capture and the line's layer, not one box
  assert.doesNotMatch(design, /slot as wide as the fallback|grows\s+to the left|in the same box as the picture/);
  assert.match(design, /tabular figures/);
  assert.match(read("README.md"), /count\.js/);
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

test("the page's scripts: theme.js and intro.js blocking in <head> before the stylesheets, then chapters.js, tour.js and count.js deferred", () => {
  // theme.js sets html[data-theme] and intro.js sets html[data-intro] and html[data-ambient] before the first paint, so
  // they are the two scripts that do not defer; both are small and do no layout work. count.js comes last: its request
  // starts after parsing and nothing waits on it (Principle 4).
  const scripts = [...html.matchAll(/<script ([^>]*)><\/script>/g)].map((m) => m[1]);
  assert.deepEqual(scripts, [`src="${asset("assets/theme.js")}"`, `src="${asset("assets/intro.js")}"`,
    `src="${asset("assets/chapters.js")}" defer`, `src="${asset("assets/tour.js")}" defer`, `src="${asset("assets/count.js")}" defer`]);
  const head = html.slice(0, html.indexOf("</head>"));
  const at = (s) => head.indexOf(s);
  const themeTag = `<script src="${asset("assets/theme.js")}">`;
  const introTag = `<script src="${asset("assets/intro.js")}">`;
  const sheet = `<link rel="stylesheet" href="${asset("assets/chapters.css")}">`;
  const lightSheet = `<link rel="stylesheet" href="${asset("assets/theme-light.css")}">`;
  for (const tag of [themeTag, introTag, sheet, lightSheet]) assert.ok(at(tag) >= 0, `${tag} sits in <head>`);
  // theme-color meta, theme.js, intro.js, chapters.css, then theme-light.css: the theme is set before
  // any stylesheet applies, so the first frame is already in the stored theme (no flash of dark before light)
  assert.ok(at('<meta name="theme-color"') < at(themeTag), "the theme-color meta comes before theme.js, which updates it");
  assert.ok(at(themeTag) < at(introTag) && at(introTag) < at(sheet) && at(sheet) < at(lightSheet),
    "theme.js, then intro.js, run before the stylesheets; the light rules load after the site's stylesheet");
  assert.ok(at(themeTag) < head.indexOf('<link rel="stylesheet"'), "theme.js runs before every stylesheet");
  assert.deepEqual([...notFound.matchAll(/<script ([^>]*)><\/script>/g)].map((m) => m[1]),
    [`src="${asset("assets/theme.js")}"`, `src="${asset("assets/404.js")}" defer`]);
  const nfHead = notFound.slice(0, notFound.indexOf("</head>"));
  assert.ok(nfHead.indexOf(themeTag) >= 0 && nfHead.indexOf(themeTag) < nfHead.indexOf('<link rel="stylesheet"'), "404.html: theme.js before every stylesheet");
  assert.ok(nfHead.indexOf(sheet) >= 0 && nfHead.indexOf(sheet) < nfHead.indexOf(lightSheet), "404.html: the light rules after the site's stylesheet");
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
  // a rule may list several selectors (the pan moves the Portfolio capture and its count line): each one is checked
  for (const sel of loops.flatMap((l) => l[0].split(", "))) {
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
  // unlit statement words keep 3:1 (opacity floor --unlit: 0.4 in dark, 0.52 in light) with at most 1px of blur
  assert.match(css, /\.wd \{ opacity: calc\(var\(--unlit\) \+ \(1 - var\(--unlit\)\) \* var\(--w, 1\)\); filter: blur\(calc\(\(1 - var\(--w, 1\)\) \* 1px\)\); \}/);
  assert.match(css.match(/:root \{[\s\S]*?\n\}/)[0], /--unlit: 0\.4;/);
  assert.doesNotMatch(intro, /innerHTML|insertAdjacentHTML|outerHTML/);
});

test("without JS: the statement is plain text, the clock reads India, chapters are not hidden", () => {
  assert.match(html, /<h2 class="statement" data-statement>Start with the portfolio, where the resume lives\. PrepGap [^<]+<\/h2>/);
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
  assert.deepEqual([...nav.matchAll(/href="([^"]+)"/g)].map((m) => m[1]), ["/", HOME, ...CHAPTERS, RESUME]);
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
  // The first paint is dark; theme.js copies data-dark or data-light into content (the light ground).
  for (const page of [html, notFound]) {
    assert.match(page, /<meta name="theme-color" content="#0a0a0a" data-dark="#0a0a0a" data-light="#e6e3dd">/);
    assert.match(page, /<meta name="color-scheme" content="dark">/);
  }
  assert.match(css, /::selection \{ background: var\(--accent\); color: var\(--on-accent\); \}/);
  // The focus ring is its own token: the CTA's orange in dark, a deeper orange on the light ground (the fill is under
  // 3:1 there).
  assert.match(css, /:focus-visible \{ outline: 2px solid var\(--focus\);/);
  assert.match(root, /--focus: var\(--accent\);/);
  assert.match(root, /--accent-text: var\(--accent-hi\);/);
});

// The light theme (owner, PRODUCT.md 2026-12-18: ship direction b "Daylight studio"; first visit dark, the system
// setting not followed, stored per origin in localStorage "theme", no cookie). The wipe is checked in a browser
// outside the repo (see README.md); these keep the contracts that would break silently, and run theme.js itself.
test("theme.js: dark by default, stored in localStorage \"theme\" only, a wipe from the control, instant without motion", () => {
  assert.ok(themeJs, "public/assets/theme.js ships");
  assert.match(themeJs, /const KEY = "theme";/);
  assert.match(themeJs, /localStorage\.getItem\(KEY\) === "light" \? "light" : "dark"/, "anything but a stored light is dark");
  assert.match(themeJs, /localStorage\.setItem\(KEY, next\)/);
  assert.match(themeJs, /catch \{ return "dark"; \}/, "blocked storage falls back to dark");
  // first visit is dark: the system preference is never read, and nothing is kept in a cookie
  assert.doesNotMatch(themeJs, /prefers-color-scheme|document\.cookie/);
  assert.match(themeJs, /root\.dataset\.theme = next;/);
  assert.match(themeJs, /meta\.content = meta\.dataset\[next\]/);
  // the wipe: one view transition, its new layer clipped by a circle from the pressed control, 380 to 500 ms
  // the choice is made at the press; each update callback applies the latest choice when it runs (theme.js run below)
  assert.match(themeJs, /document\.startViewTransition\(\(\) => apply\(theme\)\)/);
  assert.match(themeJs, /pseudoElement: "::view-transition-new\(root\)"/);
  assert.match(themeJs, /Math\.min\(500, Math\.max\(380, radius \* 0\.3\)\)/);
  assert.match(themeJs, /const WIPE_EASE = "cubic-bezier\(0\.45, 0, 0\.2, 1\)";/, "the wipe uses --ease-sweep");
  // no wipe without the API, with reduced motion, or with the site's motion paused
  assert.match(themeJs, /if \(!document\.startViewTransition \|\| lessMotion\(\)\) \{ apply\(next\); return; \}/);
  assert.match(themeJs, /prefers-reduced-motion: reduce/);
  assert.match(themeJs, /root\.dataset\.ambient === "paused"/);
  // other tabs and a bfcache restore follow the stored choice
  assert.match(themeJs, /addEventListener\("storage"/);
  assert.match(themeJs, /addEventListener\("pageshow"/);
  // the wipe's flag is cleared only by the transition that set it (a second press mid-wipe wins)
  assert.match(themeJs, /if \(id === wipes\) delete root\.dataset\.wipe;/);
});

// theme.js run in a stand-in page: a document with the theme-color meta, localStorage, and a startViewTransition that,
// like the browser, runs each update callback later (12 to 89 ms after the press in Chromium), never during the press.
function themePage(source, { stored = null, transitions = true } = {}) {
  const store = new Map(stored ? [["theme", stored]] : []);
  const on = {};
  const listen = (type, fn) => { (on[type] ||= []).push(fn); };
  const root = { dataset: {}, animate: () => ({}) };
  const meta = { dataset: { dark: "#0a0a0a", light: "#e6e3dd" }, content: "#0a0a0a" };
  const events = [];
  const pending = [];
  class Element { closest() { return this; } getBoundingClientRect() { return { left: 1200, top: 20, width: 32, height: 32 }; } }
  const document = {
    documentElement: root,
    querySelector: (s) => (s === 'meta[name="theme-color"]' ? meta : null),
    addEventListener: listen,
    dispatchEvent: (e) => { events.push(e.detail.theme); },
  };
  if (transitions) {
    document.startViewTransition = (update) => {
      let done;
      const ran = new Promise((r) => { done = r; });
      pending.push(() => { update(); done(); });
      return { ready: ran, finished: ran };
    };
  }
  const window = { matchMedia: () => ({ matches: false }), innerWidth: 1280, innerHeight: 720, addEventListener: listen };
  const localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => { store.set(k, String(v)); } };
  class CustomEvent { constructor(type, o) { this.type = type; this.detail = o.detail; } }
  vm.runInNewContext(source, { window, document, localStorage, CustomEvent, Element, Math, Promise });
  const control = new Element();
  return {
    root, meta, events, store,
    press: () => { for (const fn of on.click || []) fn({ target: control }); },
    // Run the waiting update callbacks, in the order they were queued or reversed.
    settle: (reverse = false) => { const q = pending.splice(0); for (const f of reverse ? q.reverse() : q) f(); },
  };
}

// portfolio.abhinesh.codes ships the same file (theme.js at the root of its own repo, which pins the same hash). An
// edit made here alone fails this test: change both copies together and update both pins.
const THEME_JS_SHA256 = "2d09d9f40151336064c0bbd56ec907ceccf9fb727337beeb8fa89c5bc7a4ed21";
test("theme.js is the file shared with the Portfolio, byte for byte (line endings aside)", () => {
  assert.equal(createHash("sha256").update(themeJs).digest("hex"), THEME_JS_SHA256);
});

// The theme's design notes live in an ignored folder: tracked text explains itself instead of citing them. (The pattern
// is built in pieces so this file does not match itself.)
test("tracked text cites no design note or check script from the ignored folder", () => {
  const cites = new RegExp(["THEME", "-SPEC|check", "-theme\\.cjs|b3 check", "\\.cjs|the par", "ent's call"].join(""), "i");
  for (const f of ["README.md", "DESIGN.md", "PRODUCT.md", "tests/site.test.mjs", "public/assets/theme.js", "public/assets/theme-light.css"]) {
    assert.doesNotMatch(read(f), cites, f);
  }
});

test("theme.js run: a stored light applies at once; rapid presses always end on the last press's theme", () => {
  assert.ok(themeJs, "public/assets/theme.js ships");
  // first paint: the stored choice, and dark for anything else
  assert.equal(themePage(themeJs, { stored: "light" }).root.dataset.theme, "light");
  assert.equal(themePage(themeJs, { stored: "blue" }).root.dataset.theme, "dark");
  const first = themePage(themeJs);
  assert.equal(first.root.dataset.theme, "dark");
  assert.equal(first.meta.content, "#0a0a0a");
  // One press: the stored choice changes at once, the page when the transition's update runs.
  const one = themePage(themeJs);
  one.press();
  assert.equal(one.store.get("theme"), "light");
  one.settle();
  assert.equal(one.root.dataset.theme, "light");
  assert.equal(one.meta.content, "#e6e3dd");
  // Two presses before the first update has run (one task, or a key repeat): back to dark, page and storage agree.
  for (const reverse of [false, true]) {
    for (const [presses, want] of [[2, "dark"], [3, "light"], [4, "dark"]]) {
      const p = themePage(themeJs);
      for (let i = 0; i < presses; i++) p.press();
      assert.equal(p.store.get("theme"), want, `${presses} presses: stored`);
      p.settle(reverse);
      assert.equal(p.root.dataset.theme, want, `${presses} presses${reverse ? ", updates in reverse" : ""}: page`);
      assert.equal(p.events.at(-1), want, `${presses} presses: the last themechange`);
    }
  }
  // Without the API (or with less motion) the switch is instant, and presses alternate.
  const instant = themePage(themeJs, { transitions: false });
  instant.press();
  assert.equal(instant.root.dataset.theme, "light");
  instant.press();
  assert.equal(instant.root.dataset.theme, "dark");
  assert.equal(instant.store.get("theme"), "dark");
});

test("the theme control: a static button in the bar after Pause motion's slot, named for its action, hidden without JS", () => {
  const end = html.match(/<div class="bar-end">([\s\S]*?)<\/div>/)?.[1] ?? "";
  const button = end.match(/<button class="theme-toggle" type="button" data-theme-toggle>([\s\S]*?)<\/button>/);
  assert.ok(button, "the control sits in .bar-end");
  // intro.js prepends Pause motion to .bar-end, so the order is Pause motion, theme, clock (tab order the same)
  assert.ok(end.indexOf("data-theme-toggle") < end.indexOf("data-clock"), "the control comes before the clock");
  assert.equal([...html.matchAll(/data-theme-toggle/g)].length, 1, "one control");
  // two visually hidden names, one per theme; CSS removes the one that does not apply, so the name is the action
  assert.match(button[1], /<span class="theme-name to-light">Switch to light theme<\/span>/);
  assert.match(button[1], /<span class="theme-name to-dark">Switch to dark theme<\/span>/);
  assert.equal([...button[1].matchAll(/<svg [^>]*aria-hidden="true" focusable="false"/g)].length, 2, "the sun and the moon are decorative");
  assert.doesNotMatch(button[0], /aria-pressed|aria-label|title=/, "the spans are the name; a name that changes carries no pressed state");
  // hidden until theme.js has set html[data-theme], so without JS there is no dead control
  assert.match(block(css, ".theme-toggle {"), /display: none;/);
  assert.match(css, /html\[data-theme\] \.theme-toggle \{ display: inline-flex; \}/);
  assert.match(css, /html\[data-theme="light"\] \.theme-toggle \.to-light, html:not\(\[data-theme="light"\]\) \.theme-toggle \.to-dark \{ display: none; \}/);
  assert.match(css, /\.theme-toggle \.i-moon, html\[data-theme="light"\] \.theme-toggle \.i-sun \{ display: none; \}/);
  // a 32 px box with a 44 px target, the same outline as Pause motion; the names are visually hidden, not removed
  const t = block(css, ".theme-toggle {");
  assert.match(t, /width: 32px;/);
  assert.match(t, /height: 32px;/);
  assert.match(css, /\.theme-toggle::before \{ content: ""; position: absolute; inset: -7px; \}/);
  assert.match(block(css, ".theme-name {"), /clip-path: inset\(50%\);/);
  // the tour's Skip control never sits on it
  assert.match(tour, /document\.querySelectorAll\("a, \.motion-toggle, \.theme-toggle"\)/);
  // the 404 page follows the stored theme (head script and light rules) but has no control (owner, 2026-12-18)
  assert.doesNotMatch(notFound, /data-theme-toggle/);
  // the sun and the moon are Lucide's; their licence notice ships
  assert.match(read("public/assets/ICONS-LICENSE.txt"), /Lucide sun and moon/);
});

// Ship check (2026-12-18): with both bar controls, the bar did not fit under 360 px: at 320 x 640 "Pause motion" sat
// 12 px over the site's name (measured in a browser, intro at 320). There the clock keeps its time and its city stays in the
// accessible text, visually hidden, only while the motion control is shown (without JS or with reduced motion there is
// one control and the whole clock fits).
test("narrow phones: the bar fits its name, both controls and the clock", () => {
  assert.match(html, /<p class="micro micro-end"><span class="clock-city">Dehradun<\/span> <time class="clock" data-clock>India<\/time><\/p>/);
  assert.equal([...css.matchAll(/@media \(max-width: 359px\) \{/g)].length, 1, "one narrow-phone block");
  const narrow = block(css, "@media (max-width: 359px) {");
  const rule = narrow.match(/\.bar-end:has\(> \.motion-toggle:not\(\[hidden\]\)\) \.clock-city \{([^}]*)\}/);
  assert.ok(rule, "the city hides only under 360 px and only while the motion control is shown");
  for (const d of ["position: absolute;", "width: 1px;", "height: 1px;", "overflow: hidden;", "clip-path: inset(50%);", "white-space: nowrap;"]) {
    assert.ok(rule[1].includes(d), `visually hidden, not removed: ${d}`);
  }
  assert.doesNotMatch(rule[1], /display: none|visibility: hidden/);
  assert.doesNotMatch(css.replace(/@media \(max-width: 359px\) \{[\s\S]*?\n\}/g, ""), /\.clock-city \{/, "the city shows at every other width");
});

test("the wipe: only while html[data-wipe], the new theme's layer above the old, no blend, the page stays clickable", () => {
  assert.match(css, /html\[data-wipe\]::view-transition \{ pointer-events: none; \}/);
  assert.match(css, /html\[data-wipe\]::view-transition-image-pair\(root\) \{ isolation: auto; \}/);
  const pair = block(css, "html[data-wipe]::view-transition-old(root),\nhtml[data-wipe]::view-transition-new(root) {");
  assert.match(pair, /animation: none;/);
  assert.match(pair, /mix-blend-mode: normal;/);
  assert.match(css, /html\[data-wipe\]::view-transition-old\(root\) \{ z-index: 0; \}/);
  assert.match(css, /html\[data-wipe\]::view-transition-new\(root\) \{ z-index: 1; \}/);
  // nothing else touches the view transition pseudo-elements
  assert.equal([...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/::view-transition/g)].length, 6);
  assert.doesNotMatch(light, /::view-transition/);
});

// Rules of theme-light.css as [selector list, body], comments dropped, at-rule wrappers unwrapped.
function rulesOf(source) {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, "");
  const out = [];
  const walk = (text) => {
    let i = 0;
    while (i < text.length) {
      const open = text.indexOf("{", i);
      if (open < 0) break;
      const head = text.slice(i, open).trim();
      let depth = 0, end = open;
      for (; end < text.length; end++) {
        if (text[end] === "{") depth++;
        else if (text[end] === "}" && --depth === 0) break;
      }
      const body = text.slice(open + 1, end);
      if (head.startsWith("@")) walk(body);
      else out.push([head, body]);
      i = end + 1;
    }
  };
  walk(code);
  return out;
}

test("theme-light.css: every rule scoped to the light theme, the b tokens, nothing that flattens the 3D set", () => {
  assert.ok(light, "public/assets/theme-light.css ships");
  const rules = rulesOf(light);
  assert.ok(rules.length > 5);
  for (const [sel] of rules) {
    for (const s of sel.split(/,(?![^(]*\))/).map((x) => x.trim())) assert.match(s, /^html\[data-theme="light"\]/, s);
  }
  const tokens = block(light, 'html[data-theme="light"] {');
  for (const [token, value] of [["--ink", "#e6e3dd"], ["--ink-2", "#dad6cf"], ["--line", "#c6c2ba"], ["--paper", "#0a0a0a"],
    ["--paper-2", "#2b2927"], ["--muted", "#55514a"], ["--accent-text", "#9c2f06"], ["--focus", "#9c2f06"], ["--unlit", "0.52"],
    ["--outline-a", "0.3"], ["--ground-rgb", "230 227 221"], ["--figure-rgb", "10 10 10"]]) {
    assert.ok(tokens.includes(`${token}: ${value};`), token);
  }
  assert.match(tokens, /color-scheme: light;/);
  // the CTA keeps the brand orange and its ink label in both themes
  assert.doesNotMatch(tokens, /--accent:|--accent-hi:|--on-accent:/);
  // a blend mode, filter or mask on the 3D set flattened its space in a probe
  for (const [sel, body] of rules) {
    if (/\.(cam|drift|rig|scr)\b|\.scr-/.test(sel)) assert.doesNotMatch(body, /mix-blend-mode|filter|mask/, sel);
  }
  // animations only with motion allowed, as in chapters.css
  const moving = [...light.matchAll(/@media (?:\([^)]*\) and )*\(prefers-reduced-motion: no-preference\)/g)].map((m) => block(light, m[0]));
  let outside = light;
  for (const m of moving) outside = outside.replace(m, "");
  assert.doesNotMatch(outside, /animation:\s*(?!none)[a-z]/);
  // linked, versioned, from both pages
  for (const page of [html, notFound]) assert.ok(page.includes(`<link rel="stylesheet" href="${asset("assets/theme-light.css")}">`));
});

// Fixes from the review of direction b (2026-12-18), Hub side.
test("light review fixes: soft intro strips, a quieter far screen, chapters 03 and 04 without the dark grade", () => {
  // 1. The intro's floor and ceiling strips feather into the set: no gradient in their mask has a hard stop (an
  //    opaque and a clear stop at the same place cut the passing screens with a straight edge).
  const veil = rulesOf(light).find(([sel]) => sel === 'html[data-theme="light"] .set-veil')?.[1] ?? "";
  const mask = veil.match(/(?:^|\n)\s*mask-image:\s*([^;]+);/)?.[1] ?? "";
  const grads = [...mask.matchAll(/linear-gradient\(/g)].map((m) => {
    let depth = 1, i = m.index + m[0].length;
    for (; depth; i++) depth += mask[i] === "(" ? 1 : mask[i] === ")" ? -1 : 0;
    return mask.slice(m.index + m[0].length, i - 1);
  });
  assert.equal(grads.length, 2, "a floor and a ceiling");
  for (const g of grads) {
    const stops = g.split(/,(?![^(]*\))/).slice(1).map((s) => s.trim());
    const pos = stops.map((s) => s.replace(/^(#000|transparent|rgb\([^)]*\))\s*/, ""));
    assert.equal(new Set(pos).size, pos.length, `hard stop in ${g}`);
    assert.match(stops.at(-1), /^transparent /, g);
  }
  assert.match(veil, /-webkit-mask-image:\s/);
  // 2. The far screen at rest: about 0.6 (0.82 was a heavy smudge beside the CTA).
  assert.match(light, /html\[data-theme="light"\] \.scr-f \{ opacity: 0\.6; \}/);
  // The CTA's orange is 2.43:1 against the light ground: a keyline in the deeper orange (5.81:1) draws its edge,
  // and the fill stays the brand orange.
  assert.match(block(light, 'html[data-theme="light"] .cta {'), /, 0 0 0 1px var\(--accent-text\);/);
  // 5. Chapters 03 and 04 are light captures with the dark page's grade baked in (a falloff to dark at the edges,
  //    grade.py: multiply by 1 - 0.58 * smoothstep((r - 0.55) / 0.45)) and dimmed by brightness(0.9). On the light
  //    page they read grey, so in light the dimming is off and a color-dodge layer divides the falloff back out:
  //    dodge gives base / (1 - s), so s = 0.58 * smoothstep(...) restores the capture exactly.
  assert.match(light, /html\[data-theme="light"\] :is\(\.ch3, \.ch4\) \.ch-clip img \{ filter: none; \}/);
  const lift = rulesOf(light).find(([sel]) => sel === 'html[data-theme="light"] :is(.ch3, .ch4) .ch-clip::before')?.[1] ?? "";
  assert.match(lift, /mix-blend-mode: color-dodge;/);
  assert.match(lift, /pointer-events: none;/);
  // the layer has the image's box and moves with it (the parallax --p is set on the chapter's media box)
  assert.match(lift, /height: 112%;/);
  assert.match(lift, /transform: translate3d\(0, var\(--p, 0%\), 0\);/);
  assert.match(js, /m\.box\.style\.setProperty\("--p", /);
  const ss = (t) => t * t * (3 - 2 * t);
  const want = [];
  for (let r = 55; r <= 100; r += 5) want.push([Math.round(255 * 0.58 * ss((r / 100 - 0.55) / 0.45)), r]);
  const stops = [...lift.matchAll(/rgb\((\d+) \1 \1\) (\d+)%/g)].map((m) => [Number(m[1]), Number(m[2])]);
  assert.deepEqual(stops, want);
  assert.match(lift, /radial-gradient\(ellipse farthest-corner at 50% 50%, /);
});

// Second review of b (2026-12-18): while the hero scrolls away, the screen (held back by the parallax) passes behind
// the ink name, which fell to 2:1 on phones, and the sweep's deeper foot met the page at the hero's bottom edge in a
// straight line. In light the name carries a floor of the ground: it moves with the name, so whatever passes behind
// the name sinks into it, and it runs to the hero's bottom edge, so the set ends on the page's own colour. At rest it
// is off (the screen and its shadow are untouched); it comes up over the first sixteenth of the view's scroll.
test("light: a floor of the ground behind the name while the hero scrolls away, off at rest", () => {
  const rule = (s) => rulesOf(light).find(([sel]) => sel === s)?.[1] ?? "";
  assert.match(rule('html[data-theme="light"] .name'), /position: relative;/);
  const floor = rule('html[data-theme="light"] .name::before');
  assert.ok(floor, "the floor rule");
  for (const d of ['content: "";', "position: absolute;", "z-index: -1;", "pointer-events: none;"]) assert.ok(floor.includes(d), d);
  // edge to edge and down past the hero's foot; the hero clips it at its own edges
  assert.match(floor, /left: -50vw;/);
  assert.match(floor, /right: -50vw;/);
  assert.match(floor, /bottom: -100vh;/);
  assert.match(block(css, ".hero {"), /overflow: clip;/);
  assert.match(block(css, ".hero {"), /isolation: isolate;/, "z-index -1 stays inside the hero, above the set");
  // it rises from nothing above the name to the page's ground at the name's top, with no hard stop
  assert.match(floor, /top: calc\(-1 \* var\(--floor-feather\)\);/);
  const grad = floor.match(/background: linear-gradient\(180deg, ([^;]+)\);/)?.[1] ?? "";
  const stops = grad.split(/,(?![^(]*\))/).map((s) => s.trim());
  assert.match(stops[0], /^rgb\(var\(--ground-rgb\) \/ 0\) 0%$/, "clear at the top");
  assert.match(stops.at(-1), /^var\(--ink\) var\(--floor-feather\)$/, "the page's own ground by the name's top");
  const pos = stops.map((s) => s.replace(/^(rgb\(var\(--ground-rgb\) \/ [\d.]+\)|var\(--ink\))\s+/, ""));
  assert.ok(pos.every((p) => /^(0%|calc\([\d.]+ \* var\(--floor-feather\)\)|var\(--floor-feather\))$/.test(p)), pos.join(" | "));
  assert.equal(new Set(pos).size, pos.length, `hard stop in ${grad}`);
  // off at rest, full after a sixteenth of the view: chapters.js writes --dim (scroll / view height) on the hero
  assert.match(floor, /opacity: min\(1, calc\(var\(--dim, 0\) \* 16\)\);/);
  assert.match(js, /hero\.style\.setProperty\("--dim", Math\.min\(1, y \/ vh\)\.toFixed\(3\)\);/);
  // the name, not the 3D set: nothing in the rig changes
  assert.doesNotMatch(floor, /mix-blend-mode|filter|mask/);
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

// The Sponsor link (owner, 2026-12-22): GitHub offers its Sponsors button as an iframe, which the CSP blocks
// (default-src 'none', no frames) and which would load a github.com page, with its cookies, on every visit. The owner
// chose a plain link in the site's own look instead: no frame, no CSP change, nothing asked of GitHub until it is
// followed. It sits in the home page's close row, between the name and the degree, the way the "Also" row sits in the
// hero's foot; the hero's rows stay about the work, and the 404 page stays about finding the way.
const SPONSOR = "https://github.com/sponsors/strange-exe";
const HEART = "M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5";
const sponsorLinks = (page) => [...page.matchAll(/<a\b[^>]*href="https:\/\/github\.com\/sponsors[^"]*"[^>]*>[\s\S]*?<\/a>/g)].map((m) => m[0]);
const textOf = (markup) => markup.replace(/<svg[\s\S]*?<\/svg>/g, "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

test("the Sponsor link: once, in the home page's close row, a same-tab link named for where it goes", () => {
  const links = sponsorLinks(html);
  assert.equal(links.length, 1, "one Sponsor link on the home page");
  const [a] = links;
  assert.ok(a.startsWith(`<a class="micro-link sponsor" href="${SPONSOR}">`), a);
  // the site's links open in the same tab: no target (so no opener to cut), no other attributes
  assert.doesNotMatch(a, /\starget=|\srel=|\saria-label=/);
  // the visible word starts the name (label in name); the destination follows in visually hidden text
  assert.equal(textOf(a), "Sponsor strange-exe on GitHub");
  assert.ok(a.endsWith('Sponsor<span class="sponsor-to"> strange-exe on GitHub</span></a>'), a);
  // the heart is Lucide's heart, decorative
  assert.ok(a.includes(`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${HEART}"/></svg>`), a);
  // in the close row, between the name and the degree
  const row = html.match(/<footer class="close">[\s\S]*?<div class="close-row">([\s\S]*?)\n  <\/div>/)[1];
  const parts = row.trim().split("\n").map((l) => l.trim());
  assert.deepEqual(parts, ['<p class="micro">Abhinesh Gangwar, Dehradun</p>', a, '<p class="micro micro-end">B.Tech CSE (AI &amp; ML), Graphic Era University</p>']);
  // not in the hero (the Also row and the bar stay as they are), not on the 404 page
  assert.ok(html.indexOf(a) > html.indexOf("<footer"), "below the chapters");
  assert.equal(sponsorLinks(notFound).length, 0, "the 404 page has no Sponsor link");
});

test("the Sponsor link: no iframe and no CSP change for GitHub", () => {
  for (const page of [html, notFound]) assert.doesNotMatch(page, /<iframe|github\.com\/sponsors\/[^"]*\/button/i);
  const csp = headers.match(/Content-Security-Policy: ([^\n]+)/)[1];
  assert.doesNotMatch(csp, /frame-src|child-src|github/);
  assert.match(csp, /default-src 'none'/);
  assert.match(csp, /frame-ancestors 'none'/);
});

test("the Sponsor link's styles: theme tokens only, the micro link's size, a visually hidden destination", () => {
  // the link is a micro link: its colour, underline and hover come from tokens that the light theme redefines
  assert.match(css, /\n\.micro-link \{[^}]*text-decoration-color: rgb\(var\(--figure-rgb\) \/ 0\.4\);/);
  assert.match(css, /\n\.micro-link:hover \{ color: var\(--accent-text\); text-decoration-color: currentColor; \}/);
  for (const token of ["--figure-rgb", "--accent-text", "--focus"]) assert.match(block(light, 'html[data-theme="light"] {'), new RegExp(`${token}: `), token);
  const own = [...css.matchAll(/\n([^\n{}]*\.sponsor[^{]*)\{([^}]*)\}/g)];
  assert.ok(own.length >= 3, "rules for the link, its heart and its hidden text");
  for (const [, sel, body] of own) assert.doesNotMatch(body, /#[0-9a-f]{3,8}\b|rgb\(\d|rgba\(\d/i, `${sel}: a fixed colour would not follow the theme`);
  // the heart is drawn in the text's colour, at the cue's size and weight
  const heart = block(css, ".sponsor svg {");
  for (const d of ["width: 14px;", "height: 14px;", "fill: none;", "stroke: currentColor;", "stroke-width: 1.7;", "stroke-linecap: round;", "stroke-linejoin: round;"]) {
    assert.ok(heart.includes(d), d);
  }
  // the destination stays in the accessible name, out of sight
  const hidden = block(css, ".sponsor-to {");
  for (const d of ["position: absolute;", "width: 1px;", "height: 1px;", "overflow: hidden;", "clip-path: inset(50%);", "white-space: nowrap;"]) {
    assert.ok(hidden.includes(d), d);
  }
  assert.doesNotMatch(hidden, /display: none|visibility: hidden/);
  // from 760 px the close row is the foot's three columns (the link in the middle); on phones it stacks, link last,
  // its own width (not the column's), its text in line with the lines above it (the link's 8 px padding pulled back)
  assert.match(block(css, "@media (min-width: 760px) {\n  .close-row:has(> .sponsor)"), /\.close-row:has\(> \.sponsor\) \{ display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; \}/);
  const phones = block(css, "/* ---------- Narrow screens ---------- */\n@media (max-width: 759px) {");
  assert.match(phones, /\.close-row \.sponsor \{ order: 1; align-self: flex-start; margin-left: calc\(-1 \* var\(--s1\)\); \}/);
  // the hidden text is placed inside the link
  assert.match(css, /\n\.sponsor \{ position: relative; \}/);
});

test("the Sponsor link's heart: Lucide heart under the ISC notice, and DESIGN.md and README name it", () => {
  const notice = read("public/assets/ICONS-LICENSE.txt");
  assert.match(notice, /Sponsor link: Lucide heart \(v1\.49\.0, https:\/\/lucide\.dev\)/);
  const design = read("DESIGN.md");
  assert.match(design, /Sponsor/);
  assert.match(design, /github\.com\/sponsors\/strange-exe/);
  assert.match(design, /arrow-up-right, arrow-down, sun, moon and heart/);
  assert.match(read("README.md"), /Icons: Lucide arrows, sun, moon and heart \(ISC\)/);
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

// sha256 of the plates without the baked count line (2026-12-18): the line is live text on the screen now, so a plate
// that still says "1,714 contributions" under it would show two counts. The art (heading, grid, HELLO, smiley) is the
// same capture and repaint; only the line's band is filled with the panel's ground. Each AVIF is at the lowest quality
// whose error against its lossless source, over the heading and the grid, is no worse than the plate it replaced.
const PLATES_NO_COUNT = {
  "reel-portfolio-2480.avif": "3166d4918069575ea02514b56798e9a992aea3bfa694aed90c9ba375e96b4689",
  "reel-portfolio-2480.webp": "4daaf1926b35c3e870811f1bb92292248c43492bb59959b21ed4bc68fe84d7dc",
  "reel-portfolio-1240.avif": "d272713bf6dc89f49d9220036657691d7c712ce88892849bd4ee30fa9c9b39e1",
  "reel-portfolio-1240.webp": "e16e176b05461939b75cad9222f4ccd24990cfcef4d3d51f8e771201304ca113",
  "reel-portfolio-840.avif": "bfa24dd87af5a765acb53e883dbea609f45acd1753401e507d6f7b30d4d1bb19",
  "reel-portfolio-840.webp": "73f56c7d61210c38ddb8a644b2d44b6f89afa88afbb9951f3c592c88aa2d3788",
  "reel-portfolio-m-2480.avif": "e0b7942311325d6a30f2b8c31362187e2838e55b2f8f8e29867095d5153720df",
  "reel-portfolio-m-2480.webp": "4a5bdd672544b2b2d2523e82b3cd580893bb025ad0ec4f3aef91b5bbf7e7fdb5",
  "reel-portfolio-m-1860.avif": "0d4b683fd52a5b8db930972e6d1541af0b3e03ae1e5d9222bb3bee8127909af9",
  "reel-portfolio-m-1860.webp": "529025ff9b356cb76294f158545b61b3d13e3f5ad12c2e4c6bf47ac94821ed2f",
  "reel-portfolio-m-1240.avif": "2c93eae91a00a032d645355d595b79df0013e113786ea7cad48df9688bd6cfab",
  "reel-portfolio-m-1240.webp": "a130b490cc143500ea91d7ca76c5ef738c06ca85b0397b817051ac32cf130a47",
  "reel-portfolio-m-840.avif": "0ef874b3db53b76d46e019f6a5f79f25778f46d41475a9bd8891bb5ba7caf1f9",
  "reel-portfolio-m-840.webp": "f0824cf5010902eea39df07f1af51d297c4ad5cec088e68e9322f12a12949bb2",
};
test("the Portfolio plates carry no baked count line (it is live text on the screen)", () => {
  const sha = (f) => createHash("sha256").update(readFileSync(join(PUBLIC, f))).digest("hex");
  assert.deepEqual(files.filter((f) => /^img\/reel-portfolio-/.test(f)).map((f) => f.slice(4)).sort(), Object.keys(PLATES_NO_COUNT).sort());
  for (const [f, want] of Object.entries(PLATES_NO_COUNT)) assert.equal(sha(`img/${f}`), want, f);
});

// The count line (owner, 2026-12-18): real text on the Portfolio screen, in the plate's own box, so it takes the 3D
// transform, the intro's camera move and the loop's pan with the art. The page carries the latest known figure.
const FALLBACK = "2,040"; // calendar.json total on 2026-12-26
test("the count line: text inside the plate's box, the fallback figure in the HTML, set like the captured line", () => {
  const glass = html.match(/<div class="scr scr-p bezel">\s*<div class="glass">([\s\S]*?)<span class="glow"><\/span>\s*<\/div>/)?.[1] ?? "";
  assert.ok(glass, "the Portfolio screen's glass");
  // one box holds the plate's picture and its count line
  const plate = glass.match(/<div class="plate">([\s\S]*)<\/div>\s*$/)?.[1] ?? "";
  assert.match(plate, /^\s*(<!--[\s\S]*?-->\s*)?<picture>[\s\S]*<\/picture>\s*(<!--[\s\S]*?-->\s*)?<p class="plate-count">/);
  const line = plate.match(/<p class="plate-count">([\s\S]*?)<\/p>/)?.[1] ?? "";
  // the figure starts at the label's edge, as in the capture, at any length (no slot: a slot as wide as the fallback
  // left a gap before a shorter figure and pushed a longer one past the label's edge, or off the glass)
  assert.equal(line, `<span data-count>${FALLBACK}</span> <span data-count-noun>contributions</span> in the past year.`);
  assert.doesNotMatch(html, /data-slot|plate-n\b/);
  assert.equal([...html.matchAll(/data-count>/g)].length, 1, "one figure");
  // the figure is en-US with a thousands separator, like the script writes it
  assert.equal(Number(FALLBACK.replace(/,/g, "")).toLocaleString("en-US"), FALLBACK);
  // decorative like the plate it sits on: inside the set, which is aria-hidden; no live region, no role
  const set = html.slice(html.indexOf('<div class="set" aria-hidden="true">'), html.indexOf('<div class="set-veil">'));
  assert.ok(set.includes('<p class="plate-count">'), "inside the aria-hidden set");
  assert.doesNotMatch(line, /aria-|role=/);
  // the script is versioned by content and only on the home page
  assert.ok(html.includes(`<script src="${asset("assets/count.js")}" defer></script>`));
  assert.doesNotMatch(notFound, /count\.js|data-count/);
});

test("the count line's styles: a layer the plate's size that pans with the capture, cqw sizes, the capture's colour, tabular figures", () => {
  const code = css.replace(/\/\*[\s\S]*?\*\//g, "");
  // The loop's pan moves the capture (the img, as before the count line) and the line's layer with the same keyframes.
  // The img keeps its own animation: a box holding the image and text is drawn softer on dense phone screens.
  assert.match(css, /^ {2}html\[data-ambient\] \.scr-p \.glass img, html\[data-ambient\] \.scr-p \.plate-count \{ animation: pan 29000ms linear infinite; \}$/m);
  for (const sel of [".scr-p .glass img", ".scr-p .plate-count"]) {
    assert.ok(css.includes(`html[data-ambient]:not([data-ambient="on"]) ${sel}`), `${sel} pauses unless on`);
  }
  assert.doesNotMatch(code, /\.plate\s*\{[^}]*animation|\.plate,[^{]*\{[^}]*animation/, "the plate's box itself does not move");
  const box = block(css, ".scr-p .plate {");
  assert.match(box, /position: relative;/);
  assert.match(box, /container-type: inline-size;/);
  const line = block(css, ".plate-count {");
  for (const d of ["position: absolute;", "inset: 0;", "margin: 0;", "white-space: nowrap;", "color: var(--plate-text);",
    "font-variant-numeric: tabular-nums;", "pointer-events: none;", "user-select: none;"]) {
    assert.ok(line.includes(d), d);
  }
  // The layer is the plate's own box (inset: 0), so the pan's percentages and its centre are the img's: they move as
  // one surface. The text sits by padding, which is a share of the plate's width: left 4.04%, and top 33.6% of the
  // plate's height, which is 9/28 of its width (the img's aspect-ratio): the baseline of the captured line.
  assert.match(css, /\.scr-p \.glass img \{ aspect-ratio: 28 \/ 9; \}/);
  const pad = line.match(/padding: ([\d.]+)% 0 0 ([\d.]+)%;/);
  assert.ok(pad, "padding: top 0 0 left");
  assert.ok(Math.abs(Number(pad[1]) - 33.6 * 9 / 28) < 0.01, `top padding ${pad[1]}% is 33.6% of the height`);
  assert.equal(Number(pad[2]), 4.04);
  assert.doesNotMatch(line, /\b(left|top|transform|transform-origin):/);
  assert.match(line, /font: 400 [\d.]+cqw\/[\d.]+ var\(--sans\);/, "Archivo 400, sized by the plate's width");
  assert.match(line, /letter-spacing: [\d.]+em;/, "opened up to the capture's colour and line length");
  // the capture's text colour, at a lower alpha (Archivo 400 at this size draws more ink than the capture's Inter),
  // fixed: the plate is a dark object in both themes
  assert.match(css.match(/:root \{[\s\S]*?\n\}/)[0], /--plate-text: rgb\(244 244 245 \/ 0\.\d+\);/);
  assert.doesNotMatch(light, /--plate-text|plate-count/);
  // no slot: the figure is inline text at the label's edge
  assert.doesNotMatch(code, /plate-n\b|data-slot|direction: rtl/);
  // without container units the line is not drawn (its size would be wrong); the plate stays whole
  assert.match(block(css, "@supports not (container-type: inline-size) {"), /\.plate-count \{ display: none; \}/);
  // the pan is the line's only motion: no transition or will-change, and no animation but the shared loop
  assert.doesNotMatch(code, /\.plate-count[^{]*\{[^}]*(transition|will-change)/);
  const animated = [...code.matchAll(/([^{}]*\.plate-count[^{]*)\{([^}]*)\}/g)].filter((m) => /\banimation:/.test(m[2]));
  assert.deepEqual(animated.map((m) => m[2].trim()), ["animation: pan 29000ms linear infinite;"]);
});

// count.js run in a stand-in page: a document with the figure and its noun, a fetch that answers as told, and timers
// held by the test (so the 3 s timeout can be fired at will).
function countPage(source, respond) {
  const sets = [];
  const el = (name, text) => new Proxy({ textContent: text }, { set(t, k, v) { sets.push([name, k, v]); t[k] = v; return true; } });
  const value = el("value", FALLBACK);
  const noun = el("noun", "contributions");
  const document = { querySelector: (s) => (s === "[data-count]" ? value : s === "[data-count-noun]" ? noun : null) };
  const calls = [], timers = [];
  let cleared = 0;
  const fetch = (url, init) => { calls.push([url, init]); return respond(init); };
  const setTimeout = (fn, ms) => { timers.push([fn, ms]); return timers.length; };
  const clearTimeout = () => { cleared++; };
  vm.runInNewContext(source, { document, fetch, AbortController, setTimeout, clearTimeout });
  return { value, noun, sets, calls, timers, cleared: () => cleared };
}
const settled = () => new Promise((r) => setImmediate(r));
const answer = (body, { ok = true, status = 200 } = {}) => () =>
  Promise.resolve({ ok, status, text: () => Promise.resolve(typeof body === "string" ? body : JSON.stringify(body)) });

test("count.js run: one credential-free request with a 3 s timeout; a valid total replaces the figure, en-US", async () => {
  assert.ok(countJs, "public/assets/count.js ships");
  for (const [total, want, noun] of [[1742, "1,742", "contributions"], [98765, "98,765", "contributions"], [0, "0", "contributions"],
    [1, "1", "contribution"], [1000000, "1,000,000", "contributions"], [999, "999", "contributions"]]) {
    const p = countPage(countJs, answer({ total, start: "2025-12-14", days: [] }));
    await settled();
    assert.equal(p.value.textContent, want, `total ${total}`);
    assert.equal(p.noun.textContent, noun, `total ${total}: noun`);
    assert.equal(p.calls.length, 1, "one request a load");
    const [url, init] = p.calls[0];
    assert.equal(url, "https://portfolio.abhinesh.codes/calendar.json");
    assert.equal(init.credentials, "omit");
    assert.ok(init.signal instanceof AbortSignal, "an abort signal");
    assert.equal(p.timers.length, 1);
    assert.equal(p.timers[0][1], 3000, "the timeout is 3 s");
    assert.equal(p.cleared(), 1, "the timer is cleared once the answer is in");
    assert.ok(p.sets.every(([, k]) => k === "textContent"), `writes text only: ${JSON.stringify(p.sets)}`);
  }
});

test("count.js run: anything but a safe whole total in 0..1,000,000 keeps the page's figure", async () => {
  assert.ok(countJs, "public/assets/count.js ships");
  const keeps = [
    ["a string total", answer({ total: "1742" })],
    ["a fraction", answer({ total: 1742.5 })],
    ["a negative total", answer({ total: -5 })],
    // a safe integer, and not below 0, yet it would print "-0"
    ["negative zero", answer('{"total": -0}')],
    ["over a million", answer({ total: 1000001 })],
    ["over the safe range", answer({ total: 2 ** 53 })],
    ["Infinity (as a huge literal)", answer('{"total": 1e400}')],
    ["no total", answer({ start: "2025-12-14", days: [] })],
    ["a null total", answer({ total: null })],
    ["a total of true", answer({ total: true })],
    ["an array", answer([1742])],
    ["JSON null", answer("null")],
    ["not JSON", answer("<!doctype html><title>404</title>")],
    ["an oversized body", answer(`{"total": 1742, "pad": "${"x".repeat(70000)}"}`)],
    ["a 404", answer({ total: 1742 }, { ok: false, status: 404 })],
    ["a 503", answer({ total: 1742 }, { ok: false, status: 503 })],
    ["a network error", () => Promise.reject(new TypeError("Failed to fetch"))],
    ["a CSP refusal", () => Promise.reject(new TypeError("Failed to fetch"))],
    ["a body that fails to read", () => Promise.resolve({ ok: true, status: 200, text: () => Promise.reject(new TypeError("network")) })],
  ];
  for (const [name, respond] of keeps) {
    const p = countPage(countJs, respond);
    await settled();
    assert.equal(p.value.textContent, FALLBACK, name);
    assert.equal(p.noun.textContent, "contributions", name);
    assert.deepEqual(p.sets, [], `${name}: nothing written`);
  }
});

test("count.js run: a request that outlasts 3 s is aborted and the figure stays; no figure, no request", async () => {
  // the answer never comes; the timeout aborts it
  const p = countPage(countJs, (init) => new Promise((_, reject) => {
    init.signal.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
  }));
  await settled();
  assert.equal(p.timers.length, 1);
  assert.equal(p.calls[0][1].signal.aborted, false);
  p.timers[0][0]();
  assert.equal(p.calls[0][1].signal.aborted, true, "the timer aborts the request");
  await settled();
  assert.equal(p.value.textContent, FALLBACK);
  assert.deepEqual(p.sets, []);
  // a body that still arrives after the timeout is dropped (the figure never changes after 3 s, even where an engine
  // finishes the read regardless of the abort)
  let late;
  const q = countPage(countJs, () => Promise.resolve({ ok: true, status: 200, text: () => new Promise((res) => { late = () => res('{"total": 5}'); }) }));
  await settled();
  q.timers[0][0]();
  late();
  await settled();
  assert.equal(q.value.textContent, FALLBACK, "a body read past the timeout is dropped");
  assert.deepEqual(q.sets, []);
  // a page without the figure (or without fetch) asks for nothing
  const calls = [];
  vm.runInNewContext(countJs, { document: { querySelector: () => null }, fetch: (...a) => { calls.push(a); return Promise.resolve(); },
    AbortController, setTimeout, clearTimeout });
  assert.equal(calls.length, 0);
  vm.runInNewContext(countJs, { document: { querySelector: () => ({ textContent: FALLBACK }) }, AbortController, setTimeout, clearTimeout });
});

test("count.js: plain text writes, no timers that step or retry, no storage, no cookies", () => {
  assert.doesNotMatch(countJs, /innerHTML|insertAdjacentHTML|outerHTML|document\.write|eval\(|new Function/);
  assert.doesNotMatch(countJs, /setInterval|localStorage|sessionStorage|document\.cookie|requestAnimationFrame/);
  assert.equal([...countJs.matchAll(/\bfetch\(/g)].length, 1, "one request");
  assert.match(countJs, /credentials: "omit"/);
  assert.match(countJs, /Number\.isSafeInteger\(total\)/);
  assert.match(countJs, /toLocaleString\("en-US"\)/);
});

test("payload: the page's JavaScript stays under 30 KB gzip", () => {
  const size = ["public/assets/theme.js", "public/assets/intro.js", "public/assets/chapters.js", "public/assets/tour.js",
    "public/assets/count.js"]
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
