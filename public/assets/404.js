// Not-found page: show the path the visitor asked for and offer the same path on the portfolio subdomain, where
// most old abhinesh.codes paths now live. Text only (textContent), and the link's host is fixed: the path is joined
// as a string after stripping leading slashes, so "//other.host/x" cannot turn into a link to another site.
(function () {
  "use strict";
  var path = location.pathname.replace(/^\/+/, "");
  var shown = document.querySelector("[data-path]");
  var link = document.querySelector("[data-try]");
  if (!shown || !link || !path || path === "404.html") return;
  var tail = "/" + path + location.search;
  shown.textContent = tail;
  link.href = "https://portfolio.abhinesh.codes" + tail;
})();
