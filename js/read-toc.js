/* "On this page" rail (Privacy, Terms, the sales-leadership post): marks the section in view with .is-current
 * (green edge + deep green text, see css/article.css) and aria-current="location". No scrolling is changed. */
(function () {
  "use strict";
  var rail = document.querySelector(".read-toc");
  if (!rail || !("IntersectionObserver" in window)) return;
  var links = [].slice.call(rail.querySelectorAll('a[href^="#"]'));
  var heads = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });
  var current = -1;
  var mark = function (i) {
    if (i === current) return;
    current = i;
    links.forEach(function (a, n) {
      a.classList.toggle("is-current", n === i);
      if (n === i) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
    });
  };
  var update = function () {
    var line = window.innerHeight * 0.3, idx = -1;
    heads.forEach(function (h, i) { if (h && h.getBoundingClientRect().top <= line) idx = i; });
    mark(idx < 0 ? 0 : idx);
  };
  var io = new IntersectionObserver(update, { rootMargin: "0px 0px -60% 0px" });
  heads.forEach(function (h) { if (h) io.observe(h); });
  window.addEventListener("scroll", function () { window.requestAnimationFrame(update); }, { passive: true });
  update();
})();
