// Not-found page: show the path the visitor asked for and offer the same path on the portfolio subdomain, where
// most old abhinesh.codes paths now live. Text only (text nodes and textContent), and the link's host is fixed: the
// path is joined as a string after stripping leading slashes, so "//other.host/x" cannot turn into a link to another
// site.
// The path is set three times: in the orange band and in the paper-coloured copy under it that the CSS entrance shows
// first (both decorative, with a <wbr> before each "/", "?" and "&" so a long path wraps between segments), and in the
// h1, which is what screen readers hear.
(function () {
  "use strict";
  var path = location.pathname.replace(/^\/+/, "");
  var targets = document.querySelectorAll("[data-path]");
  var said = document.querySelector("[data-path-said]");
  var link = document.querySelector("[data-try]");
  if (!targets.length || !link || !path || path === "404.html") return;
  var tail = "/" + path + location.search;
  var parts = tail.split(/(?=[\/?&])/);
  Array.prototype.forEach.call(targets, function (shown) {
    shown.textContent = "";
    parts.forEach(function (part, i) {
      if (i) shown.appendChild(document.createElement("wbr"));
      shown.appendChild(document.createTextNode(part));
    });
  });
  if (said) said.textContent = tail;
  link.href = "https://portfolio.abhinesh.codes" + tail;
})();
