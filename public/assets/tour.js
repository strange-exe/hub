// The opening tour (owner, 2026-12-11: "make it scroll automatically on start of visit with optional skip button and
// then revert back to top"). Once per browser session the page glides down by itself, holds on the statement while
// its words light and on each chapter, then glides back to the top. Without this file the page is unchanged.
//
// When it runs: the visit starts at the very top (scrollY 0) with no #hash, is not restored from history, motion is
// allowed, and this browser session has not had the tour yet (sessionStorage; if storage throws, once per page load).
// It starts about a second after the hero's entrance settles. Links stay clickable the whole time.
//
// With the intro (v8 B, intro.js in <head>): intro.js makes the once-per-tab decision for both and sets the shared
// flag; the tour follows html[data-intro]. The entrance settles when the intro's last animation ends, so the 1 s beat
// starts after the intro, and a fallback start never runs while the intro still plays. The Skip control appears with
// the intro: Skip or Esc during the intro ends the intro at its rest frame and skips the tour too.
//
// WCAG 2.2.2 (Pause, Stop, Hide): the movement starts on its own and lasts more than 5 s, so it can be stopped at any
// moment. The "Skip tour" button (first in the tab order while it shows) and the Esc key stop it and glide back to the
// top. Any other input (wheel, touch, a press, a key, Shift+Tab or a Tab that does not land on Skip, a link getting
// focus, leaving the page) stops it where the visitor is and hands them control. It pauses while the tab is hidden and
// resumes when the tab is shown again. If reduced motion turns on mid-tour, it stops in place at once.
//
// It moves the page with requestAnimationFrame + window.scrollTo, so chapters.js's scroll reveals, the statement's
// word lighting and the parallax run exactly as they do for the visitor's own scroll. Each stop is measured from live
// positions on every frame, so late images, a resize or a rotation move the targets, not the tour.
//
// html[data-tour], for tests: "pending" (waiting to start), "running", "skipping" (gliding home after Skip or Esc),
// then "done", "skipped", "cancelled" (the visitor took over) or "off" (it did not run). While the tour holds on a
// stop, html[data-tour-hold] names it ("statement", "ch1" to "ch4").
(() => {
  const root = document.documentElement;
  const KEY = "hub-tour";
  const setState = (s) => { root.dataset.tour = s; };
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const nav = performance.getEntriesByType ? performance.getEntriesByType("navigation")[0] : null;
  const hero = document.querySelector("[data-hero]");
  const statement = document.querySelector("[data-statement]");
  const chapters = [...document.querySelectorAll("[data-ch]")];
  // intro.js (in <head>) owns the once-per-tab decision when it is present: it plays the intro on the first view in a
  // tab and sets the shared flag as it starts, so here "off" means seen (or not allowed) and "running" means a fresh
  // visit. An intro already ended before this file ran was ended by the visitor's input: no tour then either.
  const intro = root.dataset.intro;
  let seen = false;
  if (intro) seen = intro !== "running" && intro !== "done";
  else {
    try {
      seen = sessionStorage.getItem(KEY) === "1";
    } catch { /* storage blocked: the tour runs once per page load instead */ }
  }
  if (seen || reduce.matches || location.hash || window.scrollY !== 0 || (nav && nav.type === "back_forward") ||
    !hero || !chapters.length || !window.requestAnimationFrame) {
    setState("off");
    return;
  }

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // Sine in-out for the glides (calm at both ends), cubic in-out for the quicker return after Skip; no even-speed
  // stretch anywhere.
  const glide = (k) => 0.5 - 0.5 * Math.cos(Math.PI * k);
  const quick = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const vh = () => window.innerHeight;
  const maxY = () => Math.max(0, root.scrollHeight - window.innerHeight);
  const clampY = (y) => clamp(y, 0, maxY());
  const top = (el) => el.getBoundingClientRect().top + window.scrollY;

  // Where each stop frames the page: y, and the range lo..hi it may be nudged within to keep text clear of the Skip
  // control. The statement: where chapters.js has lit it fully (its scrub runs from the statement's top at 92% of the
  // view to its bottom at 58%), never so far that its first line leaves the view (6% of the view; 4 px when the
  // statement is taller than half the view, as on short phones, where 6% stops before the last words light).
  const statementFrame = () => {
    const h = statement.getBoundingClientRect().height;
    const t = top(statement);
    const y = Math.min(t - vh() * 0.92 + 1.02 * (vh() * 0.34 + h), t - (h > vh() * 0.5 ? 4 : vh() * 0.06));
    return { y, lo: y, hi: Math.max(y, t - Math.min(vh() * 0.02, 4)) };
  };
  // A chapter framed in the middle of the view, or from its top when it is taller than the view; the whole chapter
  // stays in view when it fits, else its top does.
  const chapterFrame = (el) => () => {
    const h = el.getBoundingClientRect().height;
    const t = top(el);
    return h <= vh() * 0.9 ? { y: t - (vh() - h) / 2, lo: t + h - vh() + 8, hi: t - 8 } : { y: t - vh() * 0.06, lo: t - vh() * 0.12, hi: t };
  };
  const homeFrame = () => ({ y: 0, lo: 0, hi: 0 });

  // What the Skip control must never cover: every line of text (Range rects, one box per line) and every link, in page
  // coordinates. The chapter numerals rise into place as they reveal (a transform), so their height comes from their
  // clip box, which does not move.
  function keepClear() {
    const out = [];
    const sy = window.scrollY;
    const add = (l, r, t, b) => out.push({ l, r, t: t + sy, b: b + sy });
    const range = document.createRange();
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      if (!n.data.trim() || (btn && btn.contains(n))) continue;
      const num = n.parentElement && n.parentElement.closest(".ch-num");
      const box = num && num.getBoundingClientRect();
      range.selectNodeContents(n);
      for (const r of range.getClientRects()) if (r.width > 0) add(r.left, r.right, box ? box.top : r.top, box ? box.bottom : r.bottom);
    }
    // Links, and the motion and theme controls (intro.js, theme.js) in the top bar: Skip never sits on them.
    for (const a of document.querySelectorAll("a, .motion-toggle, .theme-toggle")) {
      const r = a.getBoundingClientRect();
      if (r.width > 0) add(r.left, r.right, r.top, r.bottom);
    }
    return out;
  }
  // The scroll position and control slot for a stop, worked out once per glide (and again after a resize or a layout
  // change), so a hold never drifts. The control keeps its slot if the page can be nudged (8 px steps, up to a quarter
  // of the view, within lo..hi) so that nothing sits under it; otherwise it moves to the nearest free slot along the
  // right edge (short, landscape and zoomed views have no spot that is free on every screen).
  // `near` is the slot to stay closest to: the current one, except while the intro plays (just under the top bar, out
  // of the shot) and when the tour takes over from it (back to the middle of the view, as without the intro).
  function fit(f, near = slot) {
    if (!btn) return { y: clampY(f.y), slot };
    const x0 = btn.offsetLeft;
    const x1 = x0 + btn.offsetWidth;
    const bh = btn.offsetHeight;
    const boxes = keepClear();
    const slots = [];
    for (let s = 8; s <= vh() - bh - 16; s += 8) slots.push(s);
    slots.sort((a, b) => Math.abs(a - near) - Math.abs(b - near));
    slots.unshift(near);
    for (const m of [12, 4]) {
      const near = boxes.filter((x) => x.l < x1 + m && x0 - m < x.r);
      const hits = (y, s) => near.some((x) => x.t < y + s + bh + m && y + s - m < x.b);
      for (const s of slots) {
        for (let d = 0; d <= vh() * 0.25; d += 8) {
          for (const y of d ? [f.y + d, f.y - d] : [f.y]) {
            if (y > f.hi + 0.5 || y < f.lo - 0.5) continue;
            const c = clampY(y);
            if (!hits(c, s)) return { y: c, slot: s };
          }
        }
      }
    }
    return { y: clampY(f.y), slot };
  }
  // A slot is the control's distance from the top of the view (CSSOM, so the CSP needs no inline style). Once the
  // control is in (data-moves), it changes slot by hopping: it fades out where it is, moves while unseen, and fades in
  // at the new slot (chapters.css, [data-hop]). B slid "top" across the view, over the CTA and text on the way (review
  // fix, quality 1 and 2), and "top" is a layout property.
  let hopTimer = 0;
  const HOP_OUT = 140;
  const place = (s) => {
    if (!btn || s === slot) return;
    slot = s;
    if (!("moves" in btn.dataset)) { btn.style.setProperty("--skip-top", s + "px"); return; }
    btn.dataset.hop = "";
    clearTimeout(hopTimer);
    hopTimer = setTimeout(() => {
      if (!btn) return;
      btn.style.setProperty("--skip-top", slot + "px");
      requestAnimationFrame(() => requestAnimationFrame(() => { if (btn) delete btn.dataset.hop; }));
    }, HOP_OUT);
  };
  const layout = () => window.innerWidth + "x" + window.innerHeight + ":" + root.scrollHeight;

  let mode = "pending";
  let startTimer = 0;
  let waitingToShow = false;
  let mo = null;
  let btn = null;
  let bar = null;
  let slot = 0;
  let raf = 0;
  let last = 0;
  let lastY = 0;
  let resized = false;
  let stops = [];
  let index = -1;
  let seg = null;
  let shown = -1;
  setState("pending");

  const takeOver = () => stop(mode === "skipping" ? "skipped" : "cancelled");
  const onInput = (e) => {
    if (btn && e.target instanceof Node && btn.contains(e.target)) return; // the Skip button acts on click
    takeOver();
  };
  const onKey = (e) => {
    if (e.key === "Escape" || e.key === "Esc") {
      if (mode === "running" || (mode === "pending" && btn)) skip();
      else if (mode === "pending") stop("cancelled");
      return;
    }
    if (e.key === "Shift" || e.key === "Control" || e.key === "Alt" || e.key === "Meta") return;
    // Tab: only a forward Tab onto the Skip control (the first stop in the tab order) keeps the tour, during the intro
    // too (the intro itself ends on that key, at its rest frame). Shift+Tab, a Tab from the control, or a Tab before it
    // exists hands control back wherever focus goes: Safari does not Tab to links and a Tab can leave the page for the
    // browser's own UI, so where focus lands cannot be the only judge.
    if (e.key === "Tab" && (mode === "running" || mode === "pending") && btn && !e.shiftKey && document.activeElement !== btn) return;
    if (btn && e.target === btn && (e.key === "Enter" || e.key === " ")) return;
    takeOver();
  };
  const onFocus = (e) => {
    if (btn && e.target === btn) return;
    takeOver();
  };
  const onVisibility = () => {
    if (document.hidden) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      return;
    }
    if (mode === "pending" && waitingToShow) {
      waitingToShow = false;
      begin();
    } else if ((mode === "running" || mode === "skipping") && !raf) {
      last = performance.now();
      lastY = window.scrollY;
      raf = requestAnimationFrame(tick);
    }
  };
  const onResize = () => { resized = true; };
  const onReduce = (e) => { if (e.matches) stop("off"); };
  // Leaving the page ends the tour where it is, so a return from the back/forward cache never resumes it.
  const onHide = () => stop("cancelled");

  const INPUTS = ["wheel", "touchstart", "touchmove", "pointerdown"];
  const passive = { capture: true, passive: true };
  INPUTS.forEach((t) => window.addEventListener(t, onInput, passive));
  document.addEventListener("keydown", onKey, true);
  document.addEventListener("focusin", onFocus, true);
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("resize", onResize, { passive: true });
  window.addEventListener("pagehide", onHide);
  reduce.addEventListener("change", onReduce);

  // Start a beat after the hero's entrance has settled (chapters.js marks it). The 10 s fallback is only for a signal
  // that never comes: a slow first paint can settle the entrance after 4 s (5 s measured at 1440, cold), and a 4 s
  // fallback then started the tour just before it settled. A signal that lands after the fallback still re-times the
  // start, so the beat always follows the entrance.
  function begin() {
    clearTimeout(startTimer);
    startTimer = setTimeout(start, 1000);
  }
  // While the intro plays, the Skip control is already there: it ends the intro and the tour together. It sits in the
  // first free slot under the top bar, over the dark top scrim and out of the shot, and enters late (chapters.css).
  const midSlot = () => Math.round((vh() - (btn ? btn.offsetHeight : 44)) / 2);
  let fromIntro = false;
  if (root.dataset.intro === "running") {
    makeButton();
    const topBar = document.querySelector(".bar");
    const under = topBar ? Math.ceil((topBar.getBoundingClientRect().bottom + 8) / 8) * 8 : 8;
    place(fit(homeFrame(), under).slot);
    fromIntro = true;
  }
  if (root.dataset.entrance === "done") begin();
  else {
    mo = new MutationObserver(() => {
      if (root.dataset.entrance !== "done") return;
      mo.disconnect();
      begin();
    });
    mo.observe(root, { attributes: true, attributeFilter: ["data-entrance"] });
    startTimer = setTimeout(begin, 10000);
  }

  function start() {
    if (mode !== "pending") return;
    if (mo) mo.disconnect();
    // The intro is still playing (the 10 s fallback fired, e.g. after the intro sat frozen in a hidden tab): the beat
    // starts again when it ends, so the tour never moves the page under the intro.
    if (root.dataset.intro === "running") {
      mo = new MutationObserver(() => {
        if (root.dataset.intro === "running") return;
        mo.disconnect();
        begin();
      });
      mo.observe(root, { attributes: true, attributeFilter: ["data-intro"] });
      return;
    }
    if (document.hidden) { waitingToShow = true; return; } // opened in a background tab: wait to be seen
    if (window.scrollY !== 0) return stop("off"); // the page came back scrolled (a restored position)
    if (maxY() < 40) return stop("off"); // nothing below the first view to show
    try {
      sessionStorage.setItem(KEY, "1");
    } catch { /* once per page load */ }
    stops = [];
    // One glide to the statement, lighting its words on the way (calm from the top, settling as the last words light).
    if (statement) stops.push({ frame: statementFrame, dur: (d) => clamp(2600 + d * 0.8, 2800, 3600), hold: 800, name: "statement" });
    chapters.forEach((c, i) => stops.push({ frame: chapterFrame(c), hold: 1200, name: "ch" + (i + 1) }));
    stops.push({ frame: homeFrame, dur: (d) => clamp(1600 + d * 0.45, 2400, 3600), hold: 0, home: true });
    mode = "running";
    setState("running");
    if (!btn) makeButton();
    place(fit(homeFrame(), fromIntro ? midSlot() : slot).slot); // a slot that covers nothing in the first view
    last = performance.now();
    lastY = window.scrollY;
    next();
    if (mode === "running") raf = requestAnimationFrame(tick);
  }

  // The next stop that shows something new. On a short page or a tall view, stops that land where the last one did
  // are dropped, so the tour holds only on new views; it always ends with the glide home.
  function next() {
    const prev = seg && seg.at !== undefined ? seg.at : 0;
    delete root.dataset.tourHold;
    for (;;) {
      index++;
      if (index >= stops.length) return stop("done");
      const s = stops[index];
      const f = s.frame();
      if (!s.home && Math.abs(clampY(f.y) - prev) < 60) continue;
      const r = fit(f);
      const from = window.scrollY;
      const d = Math.abs(r.y - from);
      let dur = s.dur ? s.dur(d) : clamp(900 + d * 0.6, 1300, 2400);
      if (d < 2) dur = 0;
      // The control moves to this stop's slot half way through the glide (the view it leaves stays clear, and it has
      // settled before the hold).
      seg = { s, from, at: r.y, dy: r.y - f.y, slot: r.slot, placed: false, key: layout(), dur, hold: s.hold, t: 0 };
      return;
    }
  }

  function tick(now) {
    raf = 0;
    if (mode !== "running" && mode !== "skipping") return;
    // Frame time, capped at 100 ms: the tour keeps its pace down to 10 frames a second (a 64 ms cap stretched it by up
    // to 2 s where frames over the hero ran 65-85 ms), and a longer stall (a pause, a busy main thread) slows it
    // instead of making it jump.
    const dt = clamp(now - last, 0, 100);
    last = now;
    // Anything else that moved the page since the last frame (a scrollbar drag, find in page, autoscroll) was the
    // visitor: hand control back. A resize may move it too, so that frame is not judged.
    if (!resized && Math.abs(window.scrollY - lastY) > 24) return takeOver();
    seg.t += dt;
    let y;
    let ended = false;
    if (mode === "skipping") {
      resized = false;
      const k = Math.min(1, seg.t / seg.dur);
      y = seg.from * (1 - quick(k));
      ended = k >= 1;
    } else {
      // After a resize or a layout change the stop is fitted again (target and the control's slot); otherwise the
      // offset worked out at the start of this glide is kept, so the target moves only with the page's layout.
      const f = seg.s.frame();
      if (resized || layout() !== seg.key) {
        const r = fit(f);
        seg.dy = r.y - f.y;
        seg.slot = r.slot;
        seg.key = layout();
        if (seg.placed) place(r.slot);
      }
      resized = false;
      const at = clampY(f.y + seg.dy);
      const k = seg.dur ? Math.min(1, seg.t / seg.dur) : 1;
      if (!seg.placed && k >= 0.5) { seg.placed = true; place(seg.slot); }
      y = seg.from + (at - seg.from) * glide(k);
      seg.at = at;
      if (seg.t >= seg.dur && seg.s.name && !seg.held) { seg.held = true; root.dataset.tourHold = seg.s.name; }
      ended = seg.t >= seg.dur + seg.hold;
      const p = (index + Math.min(1, seg.t / Math.max(1, seg.dur + seg.hold))) / stops.length;
      const r = Math.round(p * 500) / 500;
      if (bar && r !== shown) { shown = r; bar.style.setProperty("--tour-p", r.toFixed(3)); }
    }
    window.scrollTo(0, y);
    lastY = window.scrollY;
    if (ended) {
      if (mode === "skipping") return stop("skipped");
      next();
    }
    if (mode === "running" || mode === "skipping") raf = requestAnimationFrame(tick);
  }

  function skip() {
    // Skip during the intro: the intro jumps to its rest frame (intro.js) and the tour never starts.
    if (mode === "pending") {
      document.dispatchEvent(new Event("hub:intro-skip"));
      return stop("skipped");
    }
    if (mode !== "running") return;
    const from = window.scrollY;
    if (from < 1) return stop("skipped");
    mode = "skipping";
    setState("skipping");
    seg = { from, t: 0, dur: clamp(450 + from * 0.1, 550, 1000) };
    if (!raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }

  function stop(final) {
    if (mode === "over") return;
    mode = "over";
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    clearTimeout(startTimer);
    if (mo) mo.disconnect();
    INPUTS.forEach((t) => window.removeEventListener(t, onInput, passive));
    document.removeEventListener("keydown", onKey, true);
    document.removeEventListener("focusin", onFocus, true);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("resize", onResize);
    window.removeEventListener("pagehide", onHide);
    reduce.removeEventListener("change", onReduce);
    delete root.dataset.tourHold;
    setState(final);
    dropButton(final);
  }

  // The Skip control: built here, so the page without JS (or without the tour) never shows it. First in the tab
  // order, named by its text, and it never takes focus by itself.
  function makeButton() {
    btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tour-skip";
    btn.setAttribute("aria-keyshortcuts", "Escape");
    // Named "Skip tour" everywhere; below 1100px only "Skip" shows (chapters.css), so the control stays narrow.
    const label = document.createElement("span");
    label.textContent = "Skip";
    const word = document.createElement("span");
    word.className = "tour-word";
    word.textContent = " tour";
    label.append(word);
    bar = document.createElement("span");
    bar.className = "tour-bar";
    bar.setAttribute("aria-hidden", "true");
    btn.append(label, bar);
    btn.addEventListener("click", skip);
    document.body.prepend(btn);
    slot = btn.offsetTop;
    // Its first slot is set at once; later moves between slots hop (place() above, chapters.css .tour-skip[data-hop]).
    requestAnimationFrame(() => requestAnimationFrame(() => { if (btn) btn.dataset.moves = ""; }));
  }

  // The section the visitor is looking at: the one across the middle of the view, or the nearest to it.
  function inView() {
    const mid = vh() / 2;
    let best = hero;
    let gap = Infinity;
    for (const el of [hero, statement, ...chapters]) {
      if (!el) continue;
      const r = el.getBoundingClientRect();
      const g = r.top > mid ? r.top - mid : r.bottom < mid ? mid - r.bottom : 0;
      if (g < gap) { gap = g; best = el; }
    }
    return best;
  }

  function dropButton(final) {
    if (!btn) return;
    const b = btn;
    btn = null;
    bar = null;
    clearTimeout(hopTimer);
    if (document.activeElement === b) {
      // Never leave focus on a control that is going away, and never move the page for it. Home (done, skipped):
      // focus rests on the hero, so the next Tab reaches the portfolio link. Taken over in place (cancelled, off): it
      // rests on the section in view, so the next Tab continues from there instead of jumping back to the top.
      const rest = final === "done" || final === "skipped" ? hero : inView();
      rest.setAttribute("tabindex", "-1");
      rest.addEventListener("blur", () => rest.removeAttribute("tabindex"), { once: true });
      rest.focus({ preventScroll: true });
    }
    b.tabIndex = -1;
    b.dataset.out = "";
    setTimeout(() => b.remove(), 240);
  }
})();
