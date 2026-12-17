// The intro, "One camera move", and the ambient loop after it (v8 B2; owner, 2026-12-11: "make it like an intro or
// launch reel styled"; 2026-12-12: "it goes static after first 500ms"). Loaded in <head> without defer, so
// html[data-intro] and html[data-ambient] are set before the first paint. The motion itself is pure CSS
// (chapters.css, "The intro" and "The ambient loop"); this file only decides what plays, ends the intro, pauses the
// loop, and builds the "Pause motion" control. Without this file the page shows the static rest frame, complete.
//
// b3 (2026-12-15): the intro now ends on its last beat, the light crossing the CTA ("cta-sheen", 3150-3950 ms), with the
// name's landing ("land-2") plus 900 ms as the fallback.
//
// html[data-intro]: "running" (playing), "done" (played to its rest frame), "skipped" (ended early by the visitor or
// the Skip control), "off" (not played: already seen in this tab, reduced motion, motion paused by the visitor, a
// #hash, a back/forward visit, or no Web Animations). Once per tab session: it shares tour.js's sessionStorage flag
// ("hub-tour") and sets it as it starts, so a reload in the same tab shows the rest frame with no intro and no tour
// (tour.js reads data-intro).
//
// It ends at once, on its rest frame, on any input: wheel, touch, a press, a key (Tab included) or a scroll, and on
// the Skip control (tour.js sends "hub:intro-skip"). Taking away the value "running" removes every intro animation,
// and each one ends on its rest value, so nothing jumps. It freezes while the tab is hidden (data-intro-paused), so a
// tab opened in the background plays it when it is first seen.
//
// html[data-ambient] (the loop): "on", "idle" (the tab is hidden or the hero is off screen) or "paused" (the visitor
// pressed "Pause motion"). Absent with reduced motion. The choice is kept in localStorage "hub-motion" ("paused" or
// "playing"); a stored pause also skips the intro and the tour on later visits. The control (WCAG 2.2.2) is a button
// named for its action ("Pause motion" / "Play motion"), first in the top bar's end group; hidden with reduced motion.
(() => {
  const root = document.documentElement;
  const KEY = "hub-tour";
  const MOTION = "hub-motion";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const nav = performance.getEntriesByType ? performance.getEntriesByType("navigation")[0] : null;
  const ready = (fn) => {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn, { once: true });
    else fn();
  };

  // ---- The ambient loop and its control ----
  let paused = false;
  try {
    paused = localStorage.getItem(MOTION) === "paused";
  } catch { /* storage blocked: the choice lasts for this page only */ }
  let heroOn = true;
  let toggle = null;
  const sync = () => {
    if (reduce.matches) delete root.dataset.ambient;
    else root.dataset.ambient = paused ? "paused" : document.hidden || !heroOn ? "idle" : "on";
    if (!toggle) return;
    // The name says what a press does (review fix 4): "Pause motion" while it plays, "Play motion" while paused. A
    // label that changes with the state carries no aria-pressed (WAI-ARIA APG, Button pattern), or a screen reader
    // would announce "Play motion, toggle button, pressed".
    toggle.lastChild.textContent = paused ? "Play motion" : "Pause motion";
    if (paused) toggle.dataset.paused = "";
    else delete toggle.dataset.paused;
    toggle.hidden = reduce.matches;
  };
  sync();
  document.addEventListener("visibilitychange", sync);
  reduce.addEventListener("change", sync);
  ready(() => {
    const slot = document.querySelector(".bar-end");
    if (slot) {
      toggle = makeToggle();
      slot.prepend(toggle);
      sync();
    }
    const hero = document.querySelector("[data-hero]");
    if (!hero || !("IntersectionObserver" in window)) return;
    new IntersectionObserver((entries) => {
      heroOn = entries[entries.length - 1].isIntersecting;
      sync();
    }).observe(hero);
  });
  function makeToggle() {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "motion-toggle";
    const NS = "http://www.w3.org/2000/svg";
    const icon = (cls, d) => {
      const s = document.createElementNS(NS, "svg");
      s.setAttribute("viewBox", "0 0 10 10");
      s.setAttribute("aria-hidden", "true");
      s.setAttribute("focusable", "false");
      s.setAttribute("class", cls);
      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", d);
      s.append(p);
      return s;
    };
    const label = document.createElement("span");
    label.className = "motion-label";
    label.textContent = "Pause motion";
    b.append(icon("i-pause", "M1.5 1h2.5v8H1.5zM6 1h2.5v8H6z"), icon("i-play", "M2 1v8l7-4z"), label);
    b.addEventListener("click", () => {
      paused = !paused;
      try {
        localStorage.setItem(MOTION, paused ? "paused" : "playing");
      } catch { /* this page only */ }
      sync();
    });
    return b;
  }

  // ---- The intro ----
  let seen = false;
  try {
    seen = sessionStorage.getItem(KEY) === "1";
  } catch { /* storage blocked: the intro plays once per page load instead */ }
  if (seen || paused || reduce.matches || location.hash || (nav && nav.type === "back_forward") || !document.getAnimations) {
    root.dataset.intro = "off";
    return;
  }
  try {
    sessionStorage.setItem(KEY, "1");
  } catch { /* once per page load */ }
  root.dataset.intro = "running";

  // The set waits for its pictures (round 3, quality review 3: on Slow 4G the camera moved over empty bezels).
  // html[data-set-wait] holds the set's animations (and the name's, which are timed to the camera) at their first
  // frame, where the power-on layer still covers the set, until the four glass pictures have decoded. At most
  // SET_WAIT ms from the first frame: past that the intro goes straight to its rest frame and the pictures arrive in
  // place. The bar, the intro line and the CTA are not held: motion never delays the links.
  const SET_WAIT = 1200;
  root.dataset.setWait = "";
  ready(() => {
    let held = true;
    const release = (inTime) => {
      if (!held) return;
      held = false;
      if (!inTime) end("done");
      delete root.dataset.setWait;
    };
    requestAnimationFrame(() => setTimeout(() => release(false), SET_WAIT));
    const pics = [...document.querySelectorAll(".set .glass img")];
    Promise.all(pics.map((p) => (p.decode ? p.decode().catch(() => {}) : null))).then(() => release(true));
  });

  const INPUTS = ["wheel", "touchstart", "pointerdown", "keydown"];
  const opts = { capture: true, passive: true };
  const onInput = () => end("skipped");
  const onScroll = () => { if (window.scrollY > 2) end("skipped"); };
  const onSkip = () => end("skipped");
  const onReduce = (e) => { if (e.matches) end("skipped"); };
  // The last beat of the intro is the light crossing the CTA. If that animation never runs (an old engine that drops
  // it), the name's landing ends the intro 900 ms later instead, so "done" always comes.
  const onEnd = (e) => {
    if (e.animationName === "cta-sheen") end("done");
    else if (e.animationName === "land-2") setTimeout(() => end("done"), 900);
  };
  const pause = () => {
    if (document.hidden) root.dataset.introPaused = "";
    else delete root.dataset.introPaused;
  };

  INPUTS.forEach((t) => window.addEventListener(t, onInput, opts));
  window.addEventListener("scroll", onScroll, opts);
  document.addEventListener("hub:intro-skip", onSkip);
  document.addEventListener("animationend", onEnd, true);
  document.addEventListener("visibilitychange", pause);
  reduce.addEventListener("change", onReduce);
  pause();

  // If the stylesheet never started the move (it failed to load, or a browser dropped the animation), do not leave the
  // page waiting: two frames after the DOM is ready, no camera animation means the rest frame is all there is.
  ready(() => requestAnimationFrame(() => requestAnimationFrame(() => {
    if (root.dataset.intro !== "running") return;
    if (!document.getAnimations().some((a) => /^cam(-m|-ms)?$/.test(a.animationName))) end("done");
  })));

  function end(state) {
    if (root.dataset.intro !== "running") return;
    root.dataset.intro = state;
    delete root.dataset.introPaused;
    delete root.dataset.setWait;
    INPUTS.forEach((t) => window.removeEventListener(t, onInput, opts));
    window.removeEventListener("scroll", onScroll, opts);
    document.removeEventListener("hub:intro-skip", onSkip);
    document.removeEventListener("animationend", onEnd, true);
    document.removeEventListener("visibilitychange", pause);
    reduce.removeEventListener("change", onReduce);
  }
})();
