/* Homepage hero: the animated customer portal preview (Maddy's pick Nov 23, 2026, with the white hero). Loaded right after
   the hero markup (not deferred), so the first frame is drawn before the page paints. Styles: css/hero-portal-animation.css.

   Animation: the same approach as the GlobalRx LinkedIn videos. window.setT(seconds) draws the exact state for that time
   (no CSS transition state machines); requestAnimationFrame calls it in a loop.
   Storyboard (18 s loop): Book (fields type in, instant rate, Book pressed) > Track (truck dot runs Farmingdale to Midtown,
   steps light up, Delivered notice) > Documents (BOL and POD ready) > Invoices (invoice marked Paid) > soft reset.
   Pauses off screen and in a hidden tab; a pause/play button sits in the portal bar; reduced motion shows one complete, still
   frame (Delivered); clicking, keying, or focusing a tab stops the demo and gives the normal tabs back. All data is sample data. */
(function () {
  function init() {
    var pp = document.querySelector(".home-hero .pp");
    if (!pp) return;
    var $ = function (sel, el) { return (el || pp).querySelector(sel); };
    var tabs = Array.prototype.slice.call(pp.querySelectorAll(".pp__tabs [role=tab]"));
    var tabById = {}; tabs.forEach(function (t) { tabById[t.id] = t; });
    var tabList = $(".pp__tabs");
    var rmap = document.querySelector(".home-hero .rmap");
    var svg = rmap && rmap.querySelector(".rmap__svg");
    var foot = rmap && rmap.querySelector(".rmap__foot");
    var toast = rmap && rmap.querySelector(".rmap-toast");
    var saved = { foot: foot ? foot.innerHTML : "", toast: toast ? toast.innerHTML : "" };

    var CHECK = '<svg viewBox="0 0 20 20" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="square" aria-hidden="true" focusable="false"><path d="M4.5 10.5l3.5 3.5 7.5-8"/></svg>';

    /* scenes: one per panel, decorative (aria-hidden); the real panels stay in the page for screen readers */
    var scenes = {
      "pp-book":
        '<p class="pp__label">New shipment</p>' +
        '<div class="hx-fields">' +
          '<div class="hx-field hx-field--o"><span class="hx-flabel">Origin</span><span class="hx-input"><span class="hx-val"></span><i class="hx-caret"></i></span></div>' +
          '<div class="hx-field hx-field--d"><span class="hx-flabel">Destination</span><span class="hx-input"><span class="hx-val"></span><i class="hx-caret"></i></span></div>' +
          '<div class="hx-field hx-field--p"><span class="hx-flabel">Pallets</span><span class="hx-input"><span class="hx-val"></span><i class="hx-caret"></i></span></div>' +
        "</div>" +
        '<div class="hx-rate">' +
          '<div><span class="hx-flabel">Instant rate</span><b class="hx-rate__amt">$286.00</b></div>' +
          '<div><span class="hx-flabel">Transit</span><b>1 business day</b></div>' +
          '<div><span class="hx-flabel">Pickup</span><b>Tue, Nov 17</b></div>' +
        "</div>" +
        '<div class="hx-bookrow"><span class="hx-booked"><span class="hx-check">' + CHECK + "</span>Booked. PRO OTT-1234567</span>" +
          '<span class="btn btn--green btn--sm hx-bookbtn">Book</span></div>',
      "pp-track":
        '<div class="pp__head"><div><p class="pp__label">PRO number</p><p class="pp__pro">OTT-1234567</p>' +
          '<p class="pp__lane">Farmingdale, NY to Midtown Manhattan, NY. 2 pallets, 840 lbs</p></div>' +
          '<span class="pp-badge pp-badge--now hx-badge">Booked</span></div>' +
        '<ol class="pp-time hx-time">' +
          '<li><span class="hx-dot"></span><span class="hx-line"></span><span class="pp-time__state">Next</span><div><b>Picked up</b><span>Tue, Nov 17, 9:14 am. Farmingdale, NY</span></div></li>' +
          '<li><span class="hx-dot"></span><span class="hx-line"></span><span class="pp-time__state">Next</span><div><b>In transit</b><span>Tue, Nov 17, 2:40 pm. Left the Farmingdale <span class="nowrap">cross-dock</span></span></div></li>' +
          '<li><span class="hx-dot"></span><span class="hx-line"></span><span class="pp-time__state">Next</span><div><b>Out for delivery</b><span>Wed, Nov 18, 7:05 am. Truck 214</span></div></li>' +
          '<li><span class="hx-dot"></span><span class="pp-time__state">Next</span><div><b>Delivered</b><span>Wed, Nov 18, 10:42 am. POD signed</span></div></li>' +
        "</ol>",
      "pp-docs":
        '<p class="pp__label">Documents for OTT-1234567</p>' +
        '<ul class="pp-rows">' +
          '<li class="pp-row hx-doc"><div><b>Bill of lading (BOL)</b><span>PDF, signed at pickup, Tue, Nov 17</span></div><div class="pp-row__end"><span class="hx-ready"><span class="hx-check">' + CHECK + "</span>Ready</span></div></li>" +
          '<li class="pp-row hx-doc"><div><b>Proof of delivery (POD)</b><span>PDF, signed by the receiver, Wed, Nov 18</span></div><div class="pp-row__end"><span class="hx-ready"><span class="hx-check">' + CHECK + "</span>Ready</span></div></li>" +
        "</ul>",
      "pp-inv":
        '<p class="pp__label">Invoices</p>' +
        '<ul class="pp-rows">' +
          '<li class="pp-row"><div><b>Invoice 20481</b><span>OTT-1229930, issued Nov 10, 2026</span></div><div class="pp-row__end"><span class="pp-amt">$412.50</span><span class="pp-badge pp-badge--paid">Paid</span></div></li>' +
          '<li class="pp-row hx-inv"><div><b>Invoice 20517</b><span>OTT-1234567, issued Nov 18, 2026</span></div><div class="pp-row__end"><span class="pp-amt">$286.00</span>' +
            '<span class="hx-badges"><span class="pp-badge pp-badge--due hx-due">Due Dec 18</span><span class="pp-badge hx-paid">Paid</span></span></div></li>' +
        "</ul>" +
        '<p class="pp-total"><span>Open balance</span><b class="hx-bal">$286.00</b></p>'
    };
    var sc = {};
    Object.keys(scenes).forEach(function (id) {
      var panel = document.getElementById(id); if (!panel) return;
      var d = document.createElement("div");
      d.className = "hx-scene"; d.setAttribute("aria-hidden", "true"); d.innerHTML = scenes[id];
      panel.insertBefore(d, panel.firstChild);
      sc[id] = d;
    });
    var ind = document.createElement("span"); ind.className = "hx-ind"; ind.setAttribute("aria-hidden", "true"); tabList.appendChild(ind);
    var cur = document.createElement("span"); cur.className = "hx-cursor"; cur.setAttribute("aria-hidden", "true");
    cur.innerHTML = '<i class="hx-cursor__ring"></i><i class="hx-cursor__dot"></i>'; pp.appendChild(cur);

    /* pause / play control in the portal bar (moving content needs a way to stop it) */
    var bar = $(".pp__bar"), btn = document.createElement("button");
    btn.type = "button"; btn.className = "hx-toggle";
    var ICON_PAUSE = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M4 3h3v10H4zM9 3h3v10H9z" fill="currentColor"/></svg>';
    var ICON_PLAY = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M4.5 2.5l9 5.5-9 5.5z" fill="currentColor"/></svg>';
    var sampleTag = $(".pp__sample");
    var group = document.createElement("span"); group.className = "hx-bargroup";
    bar.insertBefore(group, sampleTag); group.appendChild(sampleTag); group.appendChild(btn);

    /* map: a highlighted copy of the Midtown route, and one truck dot that the timeline drives */
    var route = svg && svg.querySelector("#rmap-r1"), NS = "http://www.w3.org/2000/svg", rLen = 0, hxRoute, hxTruck, midStop;
    if (route) {
      rLen = route.getTotalLength();
      hxRoute = document.createElementNS(NS, "path");
      hxRoute.setAttribute("d", route.getAttribute("d")); hxRoute.setAttribute("class", "hx-route");
      hxRoute.style.strokeDasharray = rLen + " " + rLen;
      hxTruck = document.createElementNS(NS, "circle");
      hxTruck.setAttribute("class", "hx-truck"); hxTruck.setAttribute("r", "3.4");
      var hub = svg.querySelector(".m-hub");
      svg.insertBefore(hxRoute, hub); svg.insertBefore(hxTruck, hub);
      midStop = svg.querySelector('.m-stop[cx="73.8"]');
    }

    /* ---------- timeline helpers (same as the GlobalRx animation) ---------- */
    var DUR = 18;
    var clamp = function (v, a, b) { a = a == null ? 0 : a; b = b == null ? 1 : b; return Math.min(b, Math.max(a, v)); };
    var p = function (t, a, b) { return clamp((t - a) / (b - a)); };
    var ease = function (k) { return 1 - Math.pow(1 - k, 3); };
    var inout = function (k) { return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
    function show(el, k, dy) { if (!el) return; dy = dy == null ? 8 : dy; el.style.opacity = k; el.style.transform = k >= 1 ? "" : "translateY(" + ((1 - ease(k)) * dy).toFixed(2) + "px)"; }
    function setText(el, s) { if (el && el.textContent !== s) el.textContent = s; }
    function setHTML(el, s) { if (el && el.innerHTML !== s) el.innerHTML = s; }

    var SEG = [[0, "pp-tab-book", "pp-book"], [6.0, "pp-tab-track", "pp-track"], [12.0, "pp-tab-docs", "pp-docs"], [14.3, "pp-tab-inv", "pp-inv"]];
    var STEPS = [6.6, 7.8, 9.0, 10.4];   // picked up, in transit, out for delivery, delivered
    var BADGE = ["Booked", "Picked up", "In transit", "Out for delivery", "Delivered"];
    var OUT = [17.3, 17.9];              // soft reset: everything fades together

    function showTab(tabId) {
      tabs.forEach(function (t) {
        var on = t.id === tabId;
        if (t.getAttribute("aria-selected") !== String(on)) t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute("aria-controls"));
        if (panel.hidden === on) panel.hidden = !on;
      });
    }
    function box(el) {   // centre of an element, relative to the portal card
      var a = el.getBoundingClientRect(), b = pp.getBoundingClientRect();
      return { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2 };
    }
    function mix(a, b, k) { return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; }

    var typeOrigin = "11735 Farmingdale, NY", typeDest = "10018 Midtown Manhattan, NY", typePallets = "2";
    var bk = sc["pp-book"], tr = sc["pp-track"], dc = sc["pp-docs"], iv = sc["pp-inv"];
    var fO = $(".hx-field--o", bk), fD = $(".hx-field--d", bk), fP = $(".hx-field--p", bk);
    var bookBtn = $(".hx-bookbtn", bk);

    var lastT = 0;
    window.setT = function (t) {
      t = ((t % DUR) + DUR) % DUR;
      lastT = t;
      var i = 0; for (var s = 0; s < SEG.length; s++) if (t >= SEG[s][0]) i = s;
      var seg = SEG[i], prev = SEG[(i + SEG.length - 1) % SEG.length];
      showTab(seg[1]);
      var out = 1 - p(t, OUT[0], OUT[1]);   // 1 until the reset, then 0

      /* scene fade-in after each tab change; the last scene fades out with the reset */
      Object.keys(sc).forEach(function (id) {
        var k = id === seg[2] ? ease(p(t, seg[0], seg[0] + .35)) : 0;
        if (id === "pp-inv") k *= out;
        sc[id].style.opacity = id === "pp-book" && t < .35 ? ease(p(t, 0, .35)) : k;
      });

      /* tab underline glides from the previous tab to the current one */
      var a = tabById[prev[1]], b = tabById[seg[1]], kk = inout(p(t, seg[0], seg[0] + .35));
      var left = a.offsetLeft + (b.offsetLeft - a.offsetLeft) * kk, width = a.offsetWidth + (b.offsetWidth - a.offsetWidth) * kk;
      ind.style.transform = "translateX(" + left.toFixed(1) + "px)"; ind.style.width = width.toFixed(1) + "px";

      /* 1. Book: fields type in, rate appears, Book is pressed */
      function typed(f, str, a0, a1) {
        var n = Math.round(str.length * p(t, a0, a1));
        setText($(".hx-val", f), str.slice(0, n));
        var active = t >= a0 - .25 && t < a1 + .25;
        f.classList.toggle("is-active", active);
        $(".hx-caret", f).style.opacity = active && (t < a0 || t > a1 ? Math.floor(t * 2.5) % 2 === 0 : true) ? 1 : 0;
      }
      typed(fO, typeOrigin, .5, 1.5); typed(fD, typeDest, 1.75, 2.8); typed(fP, typePallets, 3.0, 3.15);
      show($(".hx-rate", bk), p(t, 3.4, 3.9));
      var press = p(t, 4.6, 4.9), pressK = Math.sin(Math.PI * press);
      bookBtn.style.transform = pressK ? "translateY(" + (pressK * 1).toFixed(2) + "px) scale(" + (1 - .03 * pressK).toFixed(3) + ")" : "";
      bookBtn.classList.toggle("is-pressed", press > 0 && press < 1);
      setText(bookBtn, t >= 4.75 ? "Booked" : "Book");
      show($(".hx-booked", bk), p(t, 4.85, 5.25), 6);

      /* soft cursor: appears for the Book press, moves to Track; returns for Documents and Invoices */
      var cB = box(bookBtn), cT = box(tabById["pp-tab-track"]), cD = box(tabById["pp-tab-docs"]), cI = box(tabById["pp-tab-inv"]);
      var start = { x: Math.max(24, cB.x - 150), y: cB.y - 70 }, pos;
      if (t < 5.3) pos = mix(start, cB, inout(p(t, 3.6, 4.45)));
      else if (t < 11.3) pos = mix(cB, cT, inout(p(t, 5.3, 5.9)));
      else if (t < 13.6) pos = mix(cT, cD, inout(p(t, 11.35, 11.9)));
      else pos = mix(cD, cI, inout(p(t, 13.6, 14.2)));
      var vis = Math.min(p(t, 3.5, 3.9), 1 - p(t, 6.3, 6.7)) + Math.min(p(t, 11.3, 11.55), 1 - p(t, 14.7, 15.1));
      var cl = 0; [[4.6, 4.9], [5.9, 6.15], [11.9, 12.15], [14.2, 14.45]].forEach(function (w) { var q = p(t, w[0], w[1]); if (q > 0 && q < 1) cl = q; });
      cur.style.opacity = clamp(vis);
      cur.style.transform = "translate(" + pos.x.toFixed(1) + "px," + pos.y.toFixed(1) + "px) scale(" + (1 - .2 * Math.sin(Math.PI * cl)).toFixed(3) + ")";
      var ring = cur.firstChild; ring.style.opacity = cl ? ((1 - cl) * .55).toFixed(3) : 0; ring.style.transform = "scale(" + (1 + 1.3 * cl).toFixed(3) + ")";

      /* 2. Track: steps light up one by one, badge follows */
      var lis = tr.querySelectorAll(".hx-time li"), done = 0;
      for (var j = 0; j < 4; j++) {
        var on = ease(p(t, STEPS[j], STEPS[j] + .45));
        var li = lis[j], dot = li.querySelector(".hx-dot"), line = li.querySelector(".hx-line");
        dot.style.setProperty("--on", on.toFixed(3));
        if (line) line.style.setProperty("--fill", ease(p(t, STEPS[j] + .2, STEPS[j + 1] - .05)).toFixed(3));
        var isDone = t >= STEPS[j] + .2;
        li.classList.toggle("is-lit", isDone);
        setText(li.querySelector(".pp-time__state"), isDone ? "Done" : (j === 0 || t >= STEPS[j - 1] + .2 ? "Now" : "Next"));
        if (isDone) done = j + 1;
      }
      setText($(".hx-badge", tr), BADGE[done]);

      /* map: route preview after the quote, solid as the truck moves, dot from Farmingdale to Midtown */
      if (hxRoute) {
        var travel = inout(p(t, STEPS[0], STEPS[3]));
        var preview = ease(p(t, 3.4, 4.2));
        hxRoute.style.strokeDashoffset = (rLen * (1 - preview)).toFixed(2);
        hxRoute.style.opacity = ((t < STEPS[0] ? .45 * preview : .45 + .55 * p(t, STEPS[0], STEPS[0] + .4)) * out).toFixed(3);
        var pt = route.getPointAtLength(rLen * travel);
        hxTruck.setAttribute("cx", pt.x.toFixed(2)); hxTruck.setAttribute("cy", pt.y.toFixed(2));
        hxTruck.style.opacity = (ease(p(t, 6.0, 6.5)) * out).toFixed(3);
        if (midStop) midStop.classList.toggle("hx-reached", t >= STEPS[3] && out > .5);
      }
      if (foot) {
        var line2 = t < 4.9 ? "Next pickup: Farmingdale, NY" : t < STEPS[0] ? "Booked for pickup, Tue, Nov 17" : t < STEPS[1] ? "Picked up in Farmingdale, NY" :
          t < STEPS[2] ? "In transit to Midtown Manhattan" : t < STEPS[3] ? "Out for delivery to Midtown Manhattan. Expected 10 am to 12 pm" : "Delivered to Midtown Manhattan, 10:42 am";
        setHTML(foot, "<b>Truck 214</b><span>" + line2 + "</span>");
      }
      var toastK = ease(p(t, 10.5, 11.0)) * out;
      if (toast) show(toast, toastK, 10);
      if (foot) foot.style.opacity = (1 - toastK).toFixed(3);   // the notice takes the truck line's place

      /* 3. Documents: BOL and POD appear, each with a check */
      var docs = dc.querySelectorAll(".hx-doc");
      show(docs[0], p(t, 12.4, 12.8)); show(docs[1], p(t, 13.0, 13.4));
      docs[0].querySelector(".hx-ready").style.opacity = ease(p(t, 12.75, 13.05));
      docs[1].querySelector(".hx-ready").style.opacity = ease(p(t, 13.35, 13.65));

      /* 4. Invoices: the new invoice arrives due, then is marked Paid; open balance goes to $0.00 */
      show($(".hx-inv", iv), p(t, 14.7, 15.1));
      var paid = ease(p(t, 15.9, 16.25));
      $(".hx-due", iv).style.opacity = (1 - paid).toFixed(3); $(".hx-paid", iv).style.opacity = paid.toFixed(3);
      setText($(".hx-bal", iv), t >= 16.0 ? "$0.00" : "$286.00");
    };

    /* ---------- playback ---------- */
    var reduce = matchMedia("(prefers-reduced-motion: reduce)");
    var STATIC_T = 11.2;   // the complete Delivered frame
    var state = { playing: false, stopped: false, inView: true, elapsed: 0, last: 0, raf: 0 };

    function setBtn() {
      var paused = !state.playing;
      btn.innerHTML = paused ? ICON_PLAY : ICON_PAUSE;
      btn.setAttribute("aria-label", state.stopped ? "Play the portal demo" : paused ? "Play the portal demo" : "Pause the portal demo");
      btn.title = btn.getAttribute("aria-label");
    }
    function frame(now) {
      state.raf = 0;
      if (!state.playing || !state.inView || document.hidden) { state.last = 0; return; }
      if (state.last) state.elapsed += Math.min(now - state.last, 100) / 1000;
      state.last = now;
      window.setT(state.elapsed);
      state.raf = requestAnimationFrame(frame);
    }
    function kick() { if (!state.raf && state.playing && state.inView && !document.hidden) { state.last = 0; state.raf = requestAnimationFrame(frame); } }
    function enter() {   // scenes on (from a stopped state)
      if (!state.stopped && pp.classList.contains("hx-playing")) return;
      state.stopped = false;
      pp.classList.add("hx-playing"); if (rmap) rmap.classList.add("hx-live");
      if (toast) setHTML(toast, saved.toast.replace(/OTT-1229930, Stamford, CT\. POD signed/, "OTT-1234567, Midtown Manhattan, NY. POD signed"));
    }
    function play(fromStart) { enter(); if (fromStart) state.elapsed = 0; state.playing = true; setBtn(); kick(); }
    function pause() { state.playing = false; setBtn(); }
    function stop(tab) {   // give the real tabs back, on the tab being clicked (or the one on screen)
      if (state.stopped) return;
      state.playing = false; state.stopped = true;
      pp.classList.remove("hx-playing");
      if (rmap) rmap.classList.remove("hx-live");
      if (foot) { foot.innerHTML = saved.foot; foot.style.opacity = ""; }
      if (toast) { toast.innerHTML = saved.toast; toast.style.opacity = ""; toast.style.transform = ""; }
      if (midStop) midStop.classList.remove("hx-reached");
      var on = tab || tabList.querySelector('[aria-selected="true"]') || tabs[0];
      showTab(on.id);
      setBtn();
    }
    window.__heroAnim = { play: play, pause: pause, stop: function () { state.playing = false; setBtn(); }, giveBack: stop };

    btn.addEventListener("click", function () {
      if (state.stopped) play(true); else if (state.playing) pause(); else play(false);
    });
    /* a person using the tabs (pointer, keyboard, or focus inside the panels) takes over */
    tabList.addEventListener("pointerdown", function (e) { var t = e.target.closest("[role=tab]"); if (t) stop(t); }, true);
    tabList.addEventListener("click", function (e) { var t = e.target.closest("[role=tab]"); if (t) stop(t); }, true);
    tabList.addEventListener("keydown", function () { stop(); }, true);
    $(".pp__panels").addEventListener("focusin", function () { stop(); });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { state.inView = es[es.length - 1].isIntersecting; kick(); }, { threshold: 0 }).observe(pp);
    }
    document.addEventListener("visibilitychange", kick);

    function startup() {
      enter();
      if (reduce.matches) { pp.classList.add("hx-still"); pause(); btn.hidden = true; window.setT(STATIC_T); return; }
      pp.classList.remove("hx-still"); btn.hidden = false;
      window.setT(0); play(true);
    }
    startup();
    if (reduce.addEventListener) reduce.addEventListener("change", function () { if (!state.stopped) startup(); });
    window.addEventListener("resize", function () { if (!state.playing && !state.stopped) window.setT(lastT); });   // re-measure the cursor and underline
  }
  if (document.querySelector(".home-hero .pp")) init();
  else document.addEventListener("DOMContentLoaded", function () { if (document.querySelector(".home-hero .pp")) init(); });
})();
