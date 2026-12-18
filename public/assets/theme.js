// The theme and its wipe (owner, 2026-12-18: "can we implement theme change transition like ( dark mode wipe )").
// One file, the same bytes on abhinesh.codes and portfolio.abhinesh.codes. Loaded in <head> without defer or async,
// after <meta name="theme-color"> and before the stylesheet, so html[data-theme] is set before the first paint and a
// stored light theme never flashes dark. No inline script or style: the Hub's CSP allows neither.
//
// html[data-theme]: "dark" (the default on a first visit, and the only theme without this file) or "light".
// The choice is kept in localStorage "theme" ("light" or "dark") per origin; with storage blocked it lasts for the
// page. The control is static markup, any element with [data-theme-toggle]; the stylesheet shows it only when
// html[data-theme] is set, so without this file there is no dead control.
//
// A press switches the theme. Where document.startViewTransition exists and the visitor has not asked for less
// motion, the new theme grows as a circle from the centre of the control to the farthest corner of the view:
// html[data-wipe] is set for the length of the transition (the stylesheet turns the default cross-fade off under it)
// and the clip-path of ::view-transition-new(root) is animated with Web Animations. The switch is instant, with no
// transition at all, when the API is missing, with prefers-reduced-motion, or when the visitor has paused motion
// with the site's own control (html[data-ambient="paused"] on the Hub, html[data-motion="paused"] on the Portfolio).
// A press during a wipe starts a new one: the browser finishes the running transition at once (CSS View Transitions,
// "skip that view transition") and still runs its update. The choice is made at the press (the update runs 12 to 89 ms
// later), and every update applies the latest choice, so presses quicker than that, a double click or a key repeat,
// still end on the last press, with the page and the stored choice in agreement.
//
// Other scripts repaint on the "themechange" event (document, detail.theme). It is dispatched inside the update
// callback, so anything drawn in script (the Portfolio's canvas) is already in the new theme when the browser takes
// the new snapshot.
(() => {
  const root = document.documentElement;
  const KEY = "theme";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  // --ease-sweep, the curve of the light that crosses the Hub's CTA: slow in, even across, soft out.
  const WIPE_EASE = "cubic-bezier(0.45, 0, 0.2, 1)";
  // 0.3 ms per px of radius, held between 380 and 500 ms: a phone and a wide desktop wipe at a similar speed.
  const wipeMs = (radius) => Math.round(Math.min(500, Math.max(380, radius * 0.3)));
  // Added to the radius. On a phone the transition's box starts above the page (it includes the address bar while
  // that shows), so the circle's centre can sit that much above the control; the margin keeps the far corner covered.
  const RADIUS_PAD = 96;

  const stored = () => {
    try { return localStorage.getItem(KEY) === "light" ? "light" : "dark"; } catch { return "dark"; }
  };
  let theme = stored();
  function apply(next) {
    theme = next;
    root.dataset.theme = next;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta && meta.dataset[next]) meta.content = meta.dataset[next];
    document.dispatchEvent(new CustomEvent("themechange", { detail: { theme: next } }));
  }
  apply(theme);

  const lessMotion = () => reduce.matches || root.dataset.ambient === "paused" || root.dataset.motion === "paused";
  let wipes = 0;
  function toggle(control) {
    const next = theme === "dark" ? "light" : "dark";
    theme = next; // the next press starts from this choice, not from what is painted yet
    try { localStorage.setItem(KEY, next); } catch { /* storage blocked: this page only */ }
    if (!document.startViewTransition || lessMotion()) { apply(next); return; }
    const box = control.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)) + RADIUS_PAD;
    const id = ++wipes;
    root.dataset.wipe = "";
    const transition = document.startViewTransition(() => apply(theme));
    transition.ready.then(() => {
      root.animate(
        { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + radius + "px at " + x + "px " + y + "px)"] },
        { duration: wipeMs(radius), easing: WIPE_EASE, pseudoElement: "::view-transition-new(root)" },
      );
    }).catch(() => { /* skipped (hidden tab, or a newer press): the theme is already applied */ });
    transition.finished.catch(() => {}).then(() => { if (id === wipes) delete root.dataset.wipe; });
  }

  document.addEventListener("click", (e) => {
    const control = e.target instanceof Element ? e.target.closest("[data-theme-toggle]") : null;
    if (control) toggle(control);
  });
  // Another tab of this origin changed the theme, or this page came back from the back/forward cache: follow, no wipe.
  window.addEventListener("storage", (e) => { if (e.key === KEY && stored() !== theme) apply(stored()); });
  window.addEventListener("pageshow", (e) => { if (e.persisted && stored() !== theme) apply(stored()); });
})();
