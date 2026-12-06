// abhinesh.codes hub: the subdomain slot in the big hostname is the site selector.
// - It cycles through the four sites the way an address bar is edited: the old subdomain is selected, then the new
//   one is typed over it. It stops for good when the visitor points at, focuses or taps a site, and holds while the
//   pointer is on the hostname itself (which opens the site shown).
// - Pause (html[data-motion="paused"], the links site's convention, which public/assets/tab-icon.js also follows)
//   stops the typing with the current word whole. A hidden tab stops it too.
// - prefers-reduced-motion: no auto-typing, no Pause button; choosing a site swaps the word at once.
// - Without this script the page is four plain links with Portfolio selected.
// - html[data-hub] records the state for tests: "cycling", "held" (a visitor chose a site), "paused" or "still".
(function () {
  "use strict";

  var root = document.documentElement;
  var slot = document.querySelector("[data-slot]");
  var nav = document.querySelector(".sites");
  if (!slot || !nav) return;

  var links = Array.prototype.slice.call(nav.querySelectorAll("a.site"));
  var url = document.querySelector("[data-url]");
  var go = document.querySelector("[data-go]");
  var goHost = document.querySelector("[data-go-host]");
  var rule = nav.querySelector(".rule");
  var pauseBtn = document.querySelector(".pause");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  var sites = links.map(function (a) {
    return { sub: a.dataset.sub, href: a.href, desc: document.querySelector('[data-desc="' + a.dataset.sub + '"]') };
  });

  var SELECT = 320, TYPE = 70, FAST_SELECT = 110, FAST_TYPE = 34, HOLD = 4200;
  var current = 0;      // the site whose details are shown
  var held = false;     // a visitor chose a site: no more auto-typing
  var paused = false;
  var hovering = false; // the pointer is on the hostname: hold until it leaves
  var timer = 0;

  root.classList.add("js");

  function placeRule(animate) {
    var navBox = nav.getBoundingClientRect();
    var box = links[current].parentElement.getBoundingClientRect();
    rule.classList.toggle("no-anim", !animate);
    rule.style.width = box.width + "px";
    rule.style.transform = "translate(" + (box.left - navBox.left) + "px," + (box.top - navBox.top) + "px)";
  }

  // Show site i's details everywhere but the slot.
  function show(i) {
    if (i === current && links[i].classList.contains("is-on")) return;
    current = i;
    var s = sites[i];
    links.forEach(function (a, n) {
      a.classList.toggle("is-on", n === i);
      if (n === i) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
    sites.forEach(function (t, n) {
      t.desc.classList.toggle("is-on", n === i);
      t.desc.classList.toggle("is-swapping", n === i);
    });
    go.href = url.href = s.href;
    goHost.textContent = s.sub + ".abhinesh.codes";
    if (!reduce.matches && goHost.animate) {
      goHost.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }],
        { duration: 360, easing: "cubic-bezier(0.16, 1, 0.3, 1)" });
    }
    placeRule(true);
  }

  function stop() { clearTimeout(timer); timer = 0; slot.classList.remove("is-selected"); }

  function canCycle() { return !held && !hovering && !paused && !reduce.matches && !document.hidden; }

  function state() {
    root.dataset.hub = paused ? "paused" : held || hovering ? "held" : canCycle() ? "cycling" : "still";
    url.classList.toggle("is-live", root.dataset.hub === "cycling" || timer !== 0);
  }

  // Select the old subdomain, then type site i's over it, one character a step (stepped, never a linear tween).
  function typeTo(i, fast, done) {
    stop();
    var word = sites[i].sub;
    var type = function () {
      var now = slot.textContent;
      if (now.length < word.length) {
        slot.textContent = word.slice(0, now.length + 1);
        timer = setTimeout(type, fast ? FAST_TYPE : TYPE);
      } else {
        timer = 0;
        state();
        if (done) done();
      }
    };
    state();
    if (slot.textContent === word) { type(); return; }
    slot.classList.add("is-selected");
    timer = setTimeout(function () {
      slot.classList.remove("is-selected");
      slot.textContent = "";
      type();
    }, fast ? FAST_SELECT : SELECT);
  }

  function cycle() {
    stop();
    state();
    if (!canCycle()) return;
    timer = setTimeout(function () {
      var next = (current + 1) % sites.length;
      typeTo(next, false, function () { show(next); cycle(); });
    }, HOLD);
  }

  // Make the slot whole for the shown site at once (Pause, hidden tab, reduced motion, pointing at the hostname).
  function settle() {
    stop();
    slot.textContent = sites[current].sub;
    state();
  }

  function choose(i) {
    held = true;
    if (i === current && slot.textContent === sites[i].sub) { stop(); state(); return; }
    show(i);
    if (reduce.matches || paused) settle();
    else typeTo(i, true);
  }

  links.forEach(function (a, i) {
    a.addEventListener("pointerenter", function () { choose(i); });
    a.addEventListener("focus", function () { choose(i); });
  });
  // Pointing at the hostname holds whatever it shows, so a click opens that site. Only while the pointer is on it:
  // it is the largest thing on the page, and a pointer crossing it on the way to the button must not end the cycle.
  url.addEventListener("pointerenter", function () { hovering = true; settle(); });
  url.addEventListener("pointerleave", function () { hovering = false; cycle(); });

  function setPaused(p) {
    paused = p;
    root.dataset.motion = paused ? "paused" : "";
    pauseBtn.setAttribute("aria-pressed", String(paused));
    if (paused) settle(); else cycle();
  }

  pauseBtn.addEventListener("click", function () { setPaused(!paused); });

  function motionChanged() {
    pauseBtn.hidden = reduce.matches;
    if (reduce.matches) settle(); else cycle();
  }
  if (reduce.addEventListener) reduce.addEventListener("change", motionChanged);

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) settle(); else cycle();
  });

  var resizeTimer = 0;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { placeRule(false); }, 100);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { placeRule(false); });

  // The AG mark's 7 s loop (CSS). Start it only once the browser's animation clock is running: two frames fired and
  // document.timeline has advanced. On a cold start the clock can stall for seconds, and a draw-in from hidden
  // strokes would show an empty mark. data-draw records the decision for tests: skip-motion | skip-clock | looping.
  var mark = document.querySelector("[data-mark]");
  if (mark) {
    if (reduce.matches) mark.dataset.draw = "skip-motion";
    else requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        var t = document.timeline && document.timeline.currentTime;
        if (typeof t !== "number" || t <= 0) { mark.dataset.draw = "skip-clock"; return; }
        mark.classList.add("looping");
        mark.dataset.draw = "looping";
      });
    });
  }

  placeRule(false);
  motionChanged();
})();
