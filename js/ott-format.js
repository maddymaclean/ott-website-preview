/* On Time Trucking, RK site format: shared behavior for every page (menu bar, phone menu, jump bar, light motion).
   No dependencies. Load with `defer`. Reduced-motion users get every element in its final state. */
(function () {
  var doc = document.documentElement;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var header = document.querySelector(".site-header");

  /* --header-h follows the real menu bar height (sticky offsets and anchor landing use it) */
  function syncHeader() { if (header) doc.style.setProperty("--header-h", header.querySelector(".site-header__inner").offsetHeight + "px"); }
  syncHeader(); addEventListener("resize", syncHeader);

  /* ---- menu bar dropdowns: click/tap toggles (hover also opens on desktop via CSS); Esc and outside click close ---- */
  var items = [].slice.call(document.querySelectorAll(".nav__item"));
  function closeAll(except) {
    items.forEach(function (it) { if (it !== except) { it.classList.remove("is-open"); if (it.contains(document.activeElement)) it.classList.add("is-shut"); it.querySelector(".nav__top").setAttribute("aria-expanded", "false"); } });
  }
  items.forEach(function (it) {
    var btn = it.querySelector(".nav__top");
    btn.addEventListener("click", function () {
      var open = !it.classList.contains("is-open") || it.classList.contains("is-shut");
      closeAll(it); it.classList.toggle("is-open", open); it.classList.toggle("is-shut", !open); btn.setAttribute("aria-expanded", String(open));
    });
    /* panels also open on keyboard focus (CSS :focus-within); .is-shut lets Esc or a second click close one that has focus */
    it.addEventListener("focusin", function () { btn.setAttribute("aria-expanded", "true"); });
    it.addEventListener("focusout", function (e) { if (!it.contains(e.relatedTarget)) { it.classList.remove("is-shut"); if (!it.classList.contains("is-open")) btn.setAttribute("aria-expanded", "false"); } });
  });
  document.addEventListener("click", function (e) { if (!e.target.closest(".nav")) closeAll(); });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    closeAll(); if (header && header.classList.contains("menu-open")) toggleMenu(false);
  });
  /* current section in the menu bar: <body data-nav="services"> marks that item */
  var cur = document.body.getAttribute("data-nav");
  if (cur) items.forEach(function (it) { if (it.getAttribute("data-nav") === cur) it.classList.add("is-current"); });

  /* ---- phone menu ---- */
  var menuBtn = document.querySelector(".menu-btn");
  function toggleMenu(open) {
    header.classList.toggle("menu-open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.style.overflow = open ? "hidden" : "";
  }
  if (menuBtn) menuBtn.addEventListener("click", function () { toggleMenu(!header.classList.contains("menu-open")); });
  /* following a link inside the phone menu closes it (anchor links on the same page) */
  document.querySelectorAll(".nav a").forEach(function (a) { a.addEventListener("click", function () { if (header.classList.contains("menu-open")) toggleMenu(false); closeAll(); }); });

  /* ---- jump bar: green underline on the section in view ---- */
  var bar = document.querySelector(".jump-bar");
  if (bar) {
    var links = [].slice.call(bar.querySelectorAll("a[href^='#']"));
    var targets = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });
    var spy = function () {
      var line = bar.getBoundingClientRect().bottom + 40, idx = -1;
      targets.forEach(function (t, i) { if (t && t.getBoundingClientRect().top <= line) idx = i; });
      links.forEach(function (a, i) { a.classList.toggle("is-current", i === idx); });
      var on = links[idx];
      if (on) { var tr = bar.querySelector(".jump-bar__track"), r = on.getBoundingClientRect(), tb = tr.getBoundingClientRect();
        if (r.left < tb.left || r.right > tb.right) tr.scrollLeft += r.left - tb.left - 24; }
    };
    addEventListener("scroll", spy, { passive: true }); spy();
  }

  /* ---- light motion: rise 12px + fade once; count-ups on the numbers band (real value stays in the HTML) ---- */
  doc.classList.add("js");
  var rise = [].slice.call(document.querySelectorAll(".rise"));
  var counts = [].slice.call(document.querySelectorAll("[data-count]"));
  if (reduce || !("IntersectionObserver" in window)) { rise.forEach(function (el) { el.classList.add("is-in"); }); return; }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target; io.unobserve(el);
      var sibs = el.parentNode ? [].slice.call(el.parentNode.children).filter(function (c) { return c.classList.contains("rise"); }) : [];
      el.style.transitionDelay = Math.min(sibs.indexOf(el), 6) * 0.06 + "s";
      el.classList.add("is-in");
    });
  }, { rootMargin: "0px 0px -8% 0px" });
  rise.forEach(function (el) { io.observe(el); });

  /* count-up (window.OTT_STATIC = true shows the final values at once, for screenshots): every figure finishes at the same moment (1.6s), commas kept, decimals from data-dec */
  var cio = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return; cio.unobserve(e.target);
      var el = e.target, end = parseFloat(el.getAttribute("data-count")), dec = +(el.getAttribute("data-dec") || 0), t0 = null, D = 1600;
      var fmt = function (v) { return v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }); };
      var step = function (now) { if (window.OTT_STATIC) { el.textContent = fmt(end); return; } if (!t0) t0 = now; var p = Math.min(1, (now - t0) / D), k = 1 - Math.pow(1 - p, 2);
        el.textContent = fmt(end * k); if (p < 1) requestAnimationFrame(step); else el.textContent = fmt(end); };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.4 });
  counts.forEach(function (el) { cio.observe(el); });
})();

/* ---- phone "See all" toggle (Dec 22, 2026, Adam's review): a grid with data-see-all="3" shows its first 3 items under 640px,
   and its button (.see-all, aria-controls = the grid id) expands the rest in place, then reads "Show fewer". Desktop and
   tablet never collapse (CSS). With JS off the button stays hidden and every item shows. ---- */
(function () {
  [].forEach.call(document.querySelectorAll("[data-see-all]"), function (grid) {
    var n = +grid.getAttribute("data-see-all") || 3, kids = [].slice.call(grid.children);
    var btn = grid.id && document.querySelector('.see-all[aria-controls="' + grid.id + '"]');
    if (!btn || kids.length <= n) return;
    kids.slice(n).forEach(function (k) { k.setAttribute("data-extra", ""); });
    grid.classList.add("is-collapsed"); btn.hidden = false;
    btn.addEventListener("click", function () {
      var open = grid.classList.contains("is-collapsed");
      grid.classList.toggle("is-collapsed", !open);
      btn.setAttribute("aria-expanded", String(open));
      btn.textContent = btn.getAttribute(open ? "data-less" : "data-more");
      if (open) kids.slice(n).forEach(function (k) { k.classList.add("is-in"); });   /* no rise-in wait for cards revealed by the button */
      else if (btn.getBoundingClientRect().top < 0) btn.scrollIntoView({ block: "center" });   /* collapsing above the fold: keep the button in view */
    });
  });
})();

/* ---- holiday calendar (#ott-holiday-cal on /quote and /technology/tools): opens on the current month, closed days filled green,
   today ringed (same holiday rules as the live /quote calendar). Separate from the menu code above so its early returns don't skip it. ---- */
(function () {
  var root = document.getElementById("ott-holiday-cal");
  if (!root || root.dataset.ottReady) return; root.dataset.ottReady = "1";
  function nthWeekday(y, m, wd, n) { var d = new Date(y, m, 1), c = 0; while (true) { if (d.getDay() === wd) { c++; if (c === n) return new Date(y, m, d.getDate()); } d.setDate(d.getDate() + 1); } }
  function lastWeekday(y, m, wd) { var d = new Date(y, m + 1, 0); while (d.getDay() !== wd) d.setDate(d.getDate() - 1); return d; }
  function holidays(y) { var h = {}; function set(dt, name) { h[dt.getFullYear() + "-" + dt.getMonth() + "-" + dt.getDate()] = name; }
    set(new Date(y, 0, 1), "New Year\u2019s Day"); set(lastWeekday(y, 4, 1), "Memorial Day"); set(new Date(y, 6, 4), "Independence Day");
    set(nthWeekday(y, 8, 1, 1), "Labor Day"); set(nthWeekday(y, 10, 4, 4), "Thanksgiving"); set(new Date(y, 11, 25), "Christmas"); return h; }
  var MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  var MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var view = new Date(today.getFullYear(), today.getMonth(), 1);
  var grid = root.querySelector("[data-cal-grid]"), label = root.querySelector("[data-cal-label]"), list = root.querySelector("[data-cal-list]");
  function render() {
    var y = view.getFullYear(), m = view.getMonth(), hol = holidays(y);
    label.textContent = MONTHS[m] + " " + y; grid.innerHTML = "";
    var first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
    for (var i = 0; i < first; i++) grid.appendChild(document.createElement("span"));
    for (var d = 1; d <= days; d++) {
      var cell = document.createElement("span"); cell.className = "cal__day"; cell.textContent = d;
      var name = hol[y + "-" + m + "-" + d];
      if (name) { cell.className += " is-closed"; cell.title = "Closed: " + name; }
      if (new Date(y, m, d).getTime() === today.getTime()) { cell.className += " is-today"; cell.setAttribute("aria-current", "date"); cell.title = (cell.title ? cell.title + ", " : "") + "Today"; }
      grid.appendChild(cell);
    }
    list.innerHTML = ""; var out = [], yy = today.getFullYear();
    for (var yr = yy; yr <= yy + 1; yr++) { var hs = holidays(yr); for (var k in hs) { var p = k.split("-"), dt = new Date(+p[0], +p[1], +p[2]); if (dt >= today) out.push([dt, hs[k]]); } }
    out.sort(function (a, b) { return a[0] - b[0]; }).slice(0, 4).forEach(function (o) {
      var li = document.createElement("li"), b = document.createElement("span"), s = document.createElement("span");
      b.className = "cal__date"; b.textContent = MON[o[0].getMonth()] + " " + o[0].getDate(); s.textContent = o[1];
      li.appendChild(b); li.appendChild(s); list.appendChild(li);
    });
  }
  root.querySelector("[data-cal-prev]").addEventListener("click", function () { view.setMonth(view.getMonth() - 1); render(); });
  root.querySelector("[data-cal-next]").addEventListener("click", function () { view.setMonth(view.getMonth() + 1); render(); });
  render();
})();


/* ---- Dark mode TRY-OUT (Dec 30, 2026; styles in css/dark-mode.css, pulled in by the @import at the top of ott-format.css).
   NOW: the site stays light unless someone asks: ?theme=dark, ?theme=light, or ?theme=auto (= follow the system setting) on
   any page. The choice is remembered for the browser tab's session, and a small bottom-right switcher
   "Try-out: Light / Dark / Auto" appears (?switcher=0 hides it; ?embed=1 = no switcher and nothing remembered, used by
   /dark-mode-tryout.html). Extra compare params: ?dmhero=forest (exact light-mode forest hero), ?dmphotos=full (no photo dimming).
   TURNING IT ON FOR REAL = ONE LINE: set AUTO_DARK below to true. Visitors then follow prefers-color-scheme (live, if they
   switch their system theme), the switcher stays hidden unless a ?theme= param is used, and ?theme=light|dark still forces.
   (Before launch also add the small inline <head> snippet written out at the top of css/dark-mode.css, so the theme is set
   before first paint on slow connections; this deferred script sets it right after the HTML is parsed.) ---- */
(function () {
  var AUTO_DARK = true;     /* <- the one-line switch: true = follow the visitor's system dark/light setting */
  var KEY = "ott-theme", root = document.documentElement, mq = matchMedia("(prefers-color-scheme: dark)");
  var q = new URLSearchParams(location.search), embed = q.get("embed") === "1", ok = /^(dark|light|auto)$/;
  var store = { get: function () { try { return sessionStorage.getItem(KEY); } catch (e) { return null; } },
                set: function (v) { if (!embed) try { sessionStorage.setItem(KEY, v); } catch (e) {} } };
  var p = (q.get("theme") || "").toLowerCase(), choice = ok.test(p) ? p : store.get();
  if (!ok.test(choice || "")) choice = null;
  if (ok.test(p)) store.set(p);
  /* darkness level try-out: ?dmlevel=deep|medium|soft, remembered for the session; the switcher's Darkness row sets it too */
  var LKEY = "ott-dm-level", lv = (q.get("dmlevel") || "").toLowerCase(), lok = /^(deep|medium|soft)$/;
  if (lok.test(lv)) { if (!embed) try { sessionStorage.setItem(LKEY, lv); } catch (e) {} }
  else { try { lv = sessionStorage.getItem(LKEY) || ""; } catch (e) { lv = ""; } if (embed || !lok.test(lv)) lv = "medium"; }   /* Maddy picked Medium (Dec 30) */
  function setLevel(v) { lv = v; if (v === "deep") root.removeAttribute("data-dm-level"); else root.setAttribute("data-dm-level", v); }
  setLevel(lv);
  if (q.get("dmhero") === "forest") root.setAttribute("data-dm-hero", "forest");
  if (q.get("dmphotos") === "full") root.setAttribute("data-dm-photos", "full");
  function mode() { var c = choice || (AUTO_DARK ? "auto" : null); if (c === "auto") return mq.matches ? "dark" : "light"; return c; }
  function apply() {
    var m = mode();
    if (m) root.setAttribute("data-theme", m); else root.removeAttribute("data-theme");   /* no choice + AUTO_DARK off = today's page, untouched */
    if (sw) [].forEach.call(sw.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.lv ? b.dataset.lv === lv : b.value === (choice || "auto")));
      if (b.dataset.lv) b.hidden = m !== "dark";   /* Darkness only matters while dark is showing */
    });
    if (sw) sw.querySelector(".dm-switch__label--lv").hidden = m !== "dark";
  }
  var onChange = function () { if (!choice || choice === "auto") apply(); };
  if (mq.addEventListener) mq.addEventListener("change", onChange); else if (mq.addListener) mq.addListener(onChange);
  var sw = null;
  if (choice && !embed && q.get("switcher") !== "0") {
    sw = document.createElement("div"); sw.className = "dm-switch"; sw.setAttribute("role", "group"); sw.setAttribute("aria-label", "Dark mode try-out");
    sw.innerHTML = '<span class="dm-switch__label">Try-out:</span>' +
      '<button type="button" value="light">Light</button><button type="button" value="dark">Dark</button><button type="button" value="auto">Auto</button>' +
      '<span class="dm-switch__label dm-switch__label--lv">Darkness:</span>' +
      '<button type="button" data-lv="deep">Deep</button><button type="button" data-lv="medium">Medium</button><button type="button" data-lv="soft">Soft</button>';
    sw.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (b.dataset.lv) {
        setLevel(b.dataset.lv); try { sessionStorage.setItem(LKEY, lv); } catch (e2) {} apply();
        var u2 = new URL(location.href); u2.searchParams.set("dmlevel", lv); history.replaceState(history.state, "", u2); return;
      }
      choice = b.value; store.set(choice); apply();
      var u = new URL(location.href); u.searchParams.set("theme", choice); history.replaceState(history.state, "", u);
    });
    document.body.appendChild(sw);
  }
  apply();
})();
