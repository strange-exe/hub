// Chapters: the Dehradun clock, chapter reveals and scroll parallax. Without this file the page is complete and static.
// Work happens only on scroll, resize, one reveal per chapter, and one clock update a minute while the tab is visible.
(() => {
  const root = document.documentElement;

  // Local time in Dehradun, refreshed on the minute; stopped while the tab is hidden. India Standard Time is a fixed
  // UTC+05:30 with no daylight saving, so plain arithmetic does it (Intl's time-zone data cost a long task at load).
  const clock = document.querySelector("[data-clock]");
  if (clock) {
    let timer = 0;
    const two = (n) => (n < 10 ? "0" : "") + n;
    const paint = () => {
      const now = new Date();
      const ist = new Date(now.getTime() + 330 * 60000);
      const h = ist.getUTCHours(), m = ist.getUTCMinutes();
      clock.textContent = ((h + 11) % 12) + 1 + ":" + two(m) + (h < 12 ? " am" : " pm");
      clock.dateTime = ist.toISOString().slice(0, 16) + "+05:30";
      clearTimeout(timer);
      if (!document.hidden) timer = setTimeout(paint, 60000 - (now.getTime() % 60000) + 40);
    };
    paint();
    document.addEventListener("visibilitychange", () => { if (document.hidden) clearTimeout(timer); else paint(); });
  }

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduce.matches || !("IntersectionObserver" in window)) {
    root.dataset.motion = "reduced";
    root.dataset.entrance = "done";
    return;
  }
  root.dataset.motion = "on";
  // The entrance is pure CSS; mark the page at rest once every entrance animation has really finished.
  const done = () => { root.dataset.entrance = "done"; };
  // Asked two frames in, when the CSS animations certainly exist, so nothing forces style before the first paint.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    // The ambient loop (chapters.css) never finishes: only animations with an end count toward the entrance.
    const running = (document.getAnimations ? document.getAnimations() : []).filter((a) => {
      const t = a.effect && a.effect.getComputedTiming ? a.effect.getComputedTiming() : null;
      return !t || t.iterations !== Infinity;
    });
    Promise.all(running.map((a) => a.finished)).then(done, done);
  }));

  // Reveal each chapter once, when a good part of it is on screen.
  const chapters = [...document.querySelectorAll("[data-ch]")];
  const reveal = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.dataset.in = "";
      reveal.unobserve(e.target);
    }
  }, { rootMargin: "0px 0px -14% 0px", threshold: 0.12 });
  chapters.forEach((c) => reveal.observe(c));

  // Parallax only for what is on screen: the hero set and the chapter images.
  const hero = document.querySelector("[data-hero]");
  const screen = document.querySelector("[data-screen]");
  const media = [...document.querySelectorAll("[data-media]")].map((m) => ({ box: m, img: m.querySelector("img"), on: false }));
  // The statement lights word by word as it scrolls through the lower half of the view. Words are split here, as text
  // nodes in spans (no HTML parsing), so without this script the sentence is plain and fully lit.
  const statement = document.querySelector("[data-statement]");
  const words = [];
  if (statement) {
    const parts = statement.textContent.trim().split(/\s+/);
    statement.textContent = "";
    parts.forEach((p, i) => {
      const s = document.createElement("span");
      s.className = "wd";
      s.textContent = p;
      s.style.setProperty("--w", "0");
      statement.append(s);
      if (i < parts.length - 1) statement.append(" ");
      words.push({ el: s, w: 0 });
    });
  }
  const SPREAD = 6;
  let heroOn = true;
  let statementOn = false;
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.target === hero) heroOn = e.isIntersecting;
      else if (e.target === statement) statementOn = e.isIntersecting;
      else { const m = media.find((x) => x.box === e.target); if (m) m.on = e.isIntersecting; }
    }
    queue();
  });
  seen.observe(hero);
  if (statement) seen.observe(statement);
  media.forEach((m) => seen.observe(m.box));

  let queued = false;
  const frame = () => {
    queued = false;
    const vh = window.innerHeight;
    const y = window.scrollY;
    const reads = media.filter((m) => m.on && m.img).map((m) => ({ m, r: m.box.getBoundingClientRect() }));
    const sr = statementOn ? statement.getBoundingClientRect() : null;
    if (sr) {
      // 0 when the statement's top meets 92% of the view, 1 when its bottom reaches 58%.
      const start = vh * 0.92 - sr.top;
      const span = vh * 0.34 + sr.height;
      const p = Math.max(0, Math.min(1, start / span));
      const n = words.length;
      words.forEach((o, i) => {
        const w = Math.max(0, Math.min(1, (p * (n + SPREAD) - i) / SPREAD));
        const r = Math.round(w * 50) / 50;
        if (r === o.w) return;
        o.w = r;
        if (r >= 1) { o.el.dataset.lit = ""; o.el.style.removeProperty("--w"); } else { delete o.el.dataset.lit; o.el.style.setProperty("--w", r.toFixed(2)); }
      });
    }
    if (heroOn && screen) {
      screen.style.setProperty("--py", (Math.min(y, vh) * 0.32).toFixed(1) + "px");
      hero.style.setProperty("--dim", Math.min(1, y / vh).toFixed(3));
    }
    for (const { m, r } of reads) {
      const t = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);
      // On the media box, not the image: the image inherits it, and so does the light theme's layer over chapters
      // 03 and 04 (theme-light.css), which has to move with the image.
      m.box.style.setProperty("--p", (Math.max(-1, Math.min(1, t)) * -5.5).toFixed(2) + "%");
    }
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue, { passive: true });

  // If the visitor switches motion off while the page is open, settle everything where it is.
  reduce.addEventListener("change", (e) => {
    if (!e.matches) return;
    window.removeEventListener("scroll", queue);
    window.removeEventListener("resize", queue);
    seen.disconnect();
    reveal.disconnect();
    chapters.forEach((c) => { c.dataset.in = ""; });
    root.dataset.motion = "reduced";
  });
})();
