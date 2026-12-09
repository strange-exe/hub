// abhinesh.codes hub, "Kinetic address". Progressive enhancement only: without this file the page is four plain links
// with Portfolio selected.
// - Pointing at or focusing a site re-sets the headline's subdomain letter by letter (old letters exit up with an
//   ease-in, new ones rise with an ease-out), the orange band springs to the new word's width, the index's square
//   springs to the row, and the Open button names the new destination at once (its text never fades out).
// - Nothing changes on its own: no timers, no cycling. When the pointer leaves the brief and the index, and focus is
//   not on a site, the page goes back to its resting state, Portfolio.
// - prefers-reduced-motion, or Pause: every change is instant (hub.css drops the hover transitions for both).
// - The Open button keeps one box for all four hosts (sizeGo), so a swap never moves its edge or arrow.
// - Pause sets html[data-motion="paused"], which public/assets/tab-icon.js follows to stop the tab icon's 7 s loop.
//   The button shows only while that loop exists (html[data-tab-icon] is "looping" or "still").
// - html[data-site] names the selected site, for tests.
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";
  const EASE_IN = "cubic-bezier(0.7, 0, 0.84, 0)";
  const SPRING = "cubic-bezier(0.34, 1.32, 0.64, 1)";
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");

  const nav = $(".index");
  const lower = $("[data-lower]");
  const sel = $("[data-sel]");
  const bg = $("[data-bg]");
  const go = $("[data-go]");
  const goHost = $("[data-go-host]");
  const marker = $("[data-marker]");
  const ghost = $(".slot-ghost");
  const mark = $("[data-mark]");
  const pauseBtn = $("[data-pause]");
  if (!nav || !lower || !sel || !bg || !go || !goHost || !marker) return;
  const sites = Array.from(nav.querySelectorAll(".site"));
  const words = sites.map((s) => s.dataset.sub + ".");
  const hosts = sites.map((s) => new URL(s.href).host);
  const descs = sites.map((s) => $('[data-desc="' + s.dataset.sub + '"]'));

  let word = $("[data-word]");
  let current = 0;
  let ratios = [];
  let paused = false;
  let pointerInside = false;
  const still = () => reduce.matches || paused;

  // Freeze an element's running transform animations where they are, so an interrupted change starts from what is on
  // screen. Not the Web Animations commit-styles method: WebKit writes it as a style attribute, which the CSP refuses.
  function freeze(el) {
    const running = el.getAnimations();
    if (!running.length) return;
    const now = getComputedStyle(el).transform;
    for (const a of running) a.cancel();
    el.style.transform = now;
  }

  function spell(el, text) {
    el.textContent = "";
    for (const ch of text) {
      const m = document.createElement("span");
      m.className = "m";
      const l = document.createElement("span");
      l.className = "l";
      l.textContent = ch;
      m.append(l);
      el.append(m);
    }
    return Array.from(el.querySelectorAll(".l"));
  }

  // How far below its mask a letter sits, as a share of its own height: 0 in place, 1.12 fully under the mask.
  function drop(l) {
    const t = getComputedStyle(l).transform;
    return t === "none" ? 0 : new DOMMatrixReadOnly(t).m42 / (l.offsetHeight || 1);
  }

  // The Open button keeps the box of its widest destination, so its edge and arrow never jump when the host changes.
  // Measured with each host in place (synchronously, so nothing paints), under the current width's constraints.
  function sizeGo() {
    go.style.minWidth = "";
    go.style.minHeight = "";
    let w = 0;
    let h = 0;
    for (const host of hosts) {
      goHost.textContent = host;
      const r = go.getBoundingClientRect();
      w = Math.max(w, r.width);
      h = Math.max(h, r.height);
    }
    goHost.textContent = hosts[current];
    go.style.minWidth = w + "px";
    go.style.minHeight = h + "px";
  }

  // The band is drawn at the widest word's width and scaled on X to the selected word, so a change can spring.
  function measure() {
    sizeGo();
    const probe = document.createElement("span");
    probe.className = "slot-word";
    probe.style.position = "absolute";
    probe.style.visibility = "hidden";
    sel.append(probe);
    const cs = getComputedStyle(sel);
    const pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    const widths = words.map((w) => { spell(probe, w); return probe.getBoundingClientRect().width + pad; });
    probe.remove();
    const max = Math.max(...widths);
    ratios = widths.map((w) => w / max);
    bg.style.right = "auto";
    bg.style.width = max + "px";
    freeze(bg);
    bg.style.transform = "scaleX(" + ratios[current] + ")";
    placeMarker(false);
  }

  function placeMarker(animate) {
    const name = $(".site-name", sites[current]);
    const n = name.getBoundingClientRect();
    const y = n.top - nav.getBoundingClientRect().top + (n.height - 14) / 2;
    const to = "translateY(" + y.toFixed(1) + "px)";
    freeze(marker);
    const from = marker.style.transform || to;
    marker.style.transform = to;
    if (animate && !still()) marker.animate([{ transform: from }, { transform: to }], { duration: 520, easing: SPRING });
  }

  // The brief's sentence (decorative: each site link carries its own). The old one leaves fast, the new one rises.
  function swapDesc(from, to) {
    const a = descs[from];
    const b = descs[to];
    if (!a || !b) return;
    for (const d of descs) for (const x of d ? d.getAnimations() : []) x.cancel();
    a.classList.remove("is-on");
    b.classList.add("is-on");
    if (still()) return;
    a.animate([{ visibility: "visible", opacity: 1 }, { visibility: "visible", opacity: 0 }],
      { duration: 140, easing: EASE_IN });
    b.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }],
      { duration: 320, delay: 140, easing: EASE_OUT, fill: "backwards" });
  }

  function select(i) {
    if (i === current) return;
    const was = current;
    current = i;
    root.dataset.site = sites[i].dataset.sub;
    sites.forEach((s, k) => s.classList.toggle("is-on", k === i));
    // the link and its words change together, so the button names where it goes at every moment
    go.href = sites[i].href;
    goHost.textContent = hosts[i];
    swapDesc(was, i);
    placeMarker(true);
    // a choice made during the CSS entrance ends it: the band is whole and the paper copy under it is gone
    for (const a of sel.getAnimations()) a.finish();
    if (ghost) for (const a of ghost.getAnimations()) a.finish();

    // the subdomain: the old word leaves up through its masks, the new word rises in letter by letter
    const next = document.createElement("span");
    next.className = "slot-word";
    next.dataset.word = "";
    const inLetters = spell(next, words[i]);
    const old = word;
    delete old.dataset.word;
    word = next;
    sel.append(next);
    if (still()) {
      for (const o of sel.querySelectorAll(".word-out")) o.remove();
      old.remove();
      freeze(bg);
      bg.style.transform = "scaleX(" + ratios[i] + ")";
      return;
    }
    // the host slides up into place; it moves, it never fades
    goHost.animate([{ transform: "translateY(0.35em)" }, { transform: "none" }], { duration: 360, easing: EASE_OUT });
    old.classList.add("word-out");
    const outLetters = Array.from(old.querySelectorAll(".l"));
    let left = outLetters.length;
    outLetters.forEach((l, k) => {
      freeze(l);
      // an interrupted letter that had not risen into view yet stays under its mask: it never sweeps up through the
      // band on its way out
      if (drop(l) >= 0.85) {
        l.style.transform = "translateY(112%)";
        if (--left === 0) old.remove();
        return;
      }
      const from = l.style.transform || "translateY(0)";
      l.animate([{ transform: from }, { transform: "translateY(-112%)" }],
        { duration: 220, delay: k * 14, easing: EASE_IN, fill: "forwards" })
        .onfinish = () => { if (--left === 0) old.remove(); };
    });
    if (!outLetters.length) old.remove();
    inLetters.forEach((l, k) => {
      l.animate([{ transform: "translateY(112%)" }, { transform: "translateY(0)" }],
        { duration: 540, delay: 80 + k * 26, easing: EASE_OUT, fill: "backwards" });
    });
    freeze(bg);
    const from = bg.style.transform;
    const to = "scaleX(" + ratios[i] + ")";
    bg.style.transform = to;
    bg.animate([{ transform: from }, { transform: to }], { duration: 640, easing: SPRING });
  }

  // Back to rest: the focused site if focus is on one, otherwise Portfolio. Never while the Open button has focus.
  function rest() {
    if (document.activeElement === go) return;
    const k = sites.indexOf(document.activeElement);
    select(k >= 0 ? k : 0);
  }

  // ---- visitor input ----
  sites.forEach((s, k) => {
    s.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") select(k); });
  });
  nav.addEventListener("focusin", (e) => {
    const k = sites.indexOf(e.target);
    if (k >= 0) select(k);
  });
  // The brief and the index are one region: the pointer can cross from a site to the Open button without the
  // headline changing. Leaving the region, by pointer or by focus, is the input that returns the page to rest.
  lower.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") pointerInside = true; });
  lower.addEventListener("pointerleave", (e) => {
    if (e.pointerType === "touch") return;
    pointerInside = false;
    rest();
  });
  lower.addEventListener("focusout", (e) => {
    const to = e.relatedTarget;
    if (!to || lower.contains(to) || pointerInside) return;
    rest();
  });
  // Raycast-style list keys: arrows move through the sites, Home and End jump to the ends
  nav.addEventListener("keydown", (e) => {
    const k = sites.indexOf(document.activeElement);
    if (k < 0) return;
    let to = -1;
    if (e.key === "ArrowDown") to = (k + 1) % sites.length;
    else if (e.key === "ArrowUp") to = (k - 1 + sites.length) % sites.length;
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = sites.length - 1;
    if (to < 0) return;
    e.preventDefault();
    sites[to].focus();
  });

  // ---- Pause: the only thing that loops is the tab icon (public/assets/tab-icon.js, 7 s) ----
  if (pauseBtn) {
    const syncPause = () => {
      const icon = root.dataset.tabIcon;
      pauseBtn.hidden = reduce.matches || !(icon === "looping" || icon === "still");
    };
    pauseBtn.addEventListener("click", () => {
      paused = !paused;
      root.dataset.motion = paused ? "paused" : "";
      // whatever is moving (the entrance, a swap) ends now, at its end state; nothing on the page loops
      if (paused) for (const a of document.getAnimations()) a.finish();
      pauseBtn.setAttribute("aria-pressed", String(paused));
    });
    new MutationObserver(syncPause).observe(root, { attributes: true, attributeFilter: ["data-tab-icon"] });
    reduce.addEventListener("change", syncPause);
    syncPause();
  }

  // ---- start ----
  nav.classList.add("js");
  root.dataset.site = sites[0].dataset.sub;
  spell(word, words[0]);
  let resizeFrame = 0;
  addEventListener("resize", () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(measure);
  });
  measure();
  if (document.fonts) document.fonts.ready.then(measure);

  // The mark draws in once, and only on a running animation clock: a stalled cold-start clock would otherwise leave
  // an empty mark. data-draw records the decision for tests.
  if (mark) {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const t = document.timeline && document.timeline.currentTime;
      if (still()) mark.dataset.draw = "skip-motion";
      else if (typeof t !== "number" || t <= 0) mark.dataset.draw = "skip-clock";
      else { mark.classList.add("draw"); mark.dataset.draw = "drawn"; }
    }));
  }
})();
