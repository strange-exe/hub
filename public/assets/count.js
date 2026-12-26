// The count line on the hero's Portfolio screen ("2,040 contributions in the past year.", index.html .plate-count).
// The page carries the latest known figure, so it is complete without this script. Once per load it reads the
// Portfolio's own calendar.json (rebuilt from GitHub every day; served with Access-Control-Allow-Origin: *) and, when
// a sane total answers within 3 s, writes it in. Anything else (offline, blocked, slow, not the file, an odd total)
// keeps the page's figure. Text only, through textContent. Deferred: nothing waits on it, the intro and the links
// least of all. The CSP's connect-src allows this one origin.
(() => {
  const SOURCE = "https://portfolio.abhinesh.codes/calendar.json";
  const WAIT_MS = 3000;
  const MAX_TOTAL = 1000000;
  // The file is under 1 KB; a body far past that is not it.
  const MAX_CHARS = 65536;

  const value = document.querySelector("[data-count]");
  const noun = document.querySelector("[data-count-noun]");
  if (!value || typeof fetch !== "function" || typeof AbortController !== "function") return;

  const control = new AbortController();
  const timer = setTimeout(() => control.abort(), WAIT_MS);
  fetch(SOURCE, { credentials: "omit", referrerPolicy: "no-referrer", signal: control.signal })
    .then((res) => (res.ok ? res.text() : null))
    .then((body) => {
      // Past the timeout nothing changes, even if an engine finished the read regardless of the abort.
      if (control.signal.aborted || typeof body !== "string" || body.length > MAX_CHARS) return;
      const data = JSON.parse(body);
      const total = data && typeof data === "object" ? data.total : undefined;
      // -0 is a safe integer and not below 0, but it would print "-0".
      if (!Number.isSafeInteger(total) || total < 0 || total > MAX_TOTAL || Object.is(total, -0)) return;
      value.textContent = total.toLocaleString("en-US");
      if (noun) noun.textContent = total === 1 ? "contribution" : "contributions";
    })
    .catch(() => { /* the page's figure stays */ })
    .then(() => clearTimeout(timer));
})();
