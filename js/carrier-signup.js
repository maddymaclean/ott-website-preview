/* Carrier sign-up on /carriers#join (Flexport idea 2), TEST MODE.
 *
 * Step 1 looks the MC or USDOT number up and fills in the company as read-only confirm fields (with an Edit option).
 * Step 2 collects the contact, equipment, lanes, and a password. Submit opens the status page /carrier-status?id=...
 *
 * Nothing is sent anywhere. The lookup uses the small SAMPLE table below (fictional carriers; the numbers are outside
 * the ranges FMCSA has issued, so they can't match a real company).
 *
 * Real version: the browser calls the portal backend (e.g. GET /api/carriers/lookup?mc=...), and the backend calls
 * FMCSA's QCMobile API, which needs a webKey (free, from https://mobile.fmcsa.dot.gov/QCDevsite/):
 *   GET https://mobile.fmcsa.dot.gov/qc/services/carriers/docket-number/{mc}?webKey=KEY   (MC number)
 *   GET https://mobile.fmcsa.dot.gov/qc/services/carriers/{usdot}?webKey=KEY              (USDOT number)
 *   GET .../carriers/{usdot}/authority  and  .../carriers/{usdot}/docket-numbers          (authority, MC)
 * The webKey stays on the server; never put it in this file. Submit then POSTs to the carrier sign-up endpoint
 * (today /api/carrier-signups), which creates the portal account and returns the sign-up id for the status page.
 */
(function () {
  "use strict";
  var form = document.getElementById("carrier-signup");
  if (!form) return;

  /* SAMPLE DATA (test mode only). Try MC 9000101, MC 9000202, MC 9000303, or USDOT 99000404. */
  var SAMPLE_CARRIERS = [
    { mc: "9000101", dot: "99000101", legal: "Sample Carrier LLC", dba: "Sample Freight Lines",
      address: "100 Example Road, Edison, NJ 08817", phone: "(555) 010-0101",
      authority: "Active: common carrier (sample)", insurance: "Liability $1,000,000 and cargo $100,000 on file (sample)" },
    { mc: "9000202", dot: "99000202", legal: "Northwind Freight Inc.", dba: "",
      address: "25 Sample Avenue, Hartford, CT 06103", phone: "(555) 010-0202",
      authority: "Active: common and contract carrier (sample)", insurance: "Liability $1,000,000 on file; cargo not listed (sample)" },
    { mc: "9000303", dot: "99000303", legal: "Example Haulers Corp.", dba: "EH Logistics",
      address: "7 Test Street, Yonkers, NY 10701", phone: "(555) 010-0303",
      authority: "Inactive (sample)", insurance: "None on file (sample)" },
    { mc: "", dot: "99000404", legal: "Sample Box Truck Co.", dba: "",
      address: "300 Demo Lane, Hicksville, NY 11801", phone: "(555) 010-0404",
      authority: "USDOT only, no MC authority (sample)", insurance: "Liability $750,000 on file (sample)" }
  ];
  var SAMPLE_ID = "OTC-2611-0417";   /* sample sign-up id for the bookmarkable status page */

  var $ = function (id) { return document.getElementById(id); };
  var lookup = $("ca-lookup"), lookupBtn = $("ca-lookup-btn"), msg = $("ca-lookup-msg");
  var block = $("ca-company-block"), editBtn = $("ca-edit-btn"), title = $("ca-company-title"), note = $("ca-company-note");
  var source = $("ca-source"), summary = $("ca-summary");
  var companyIds = ["ca-company", "ca-dba", "ca-mc", "ca-dot", "ca-address", "ca-company-phone"];
  var loaded = form.querySelector('[name="formLoadedAt"]');
  if (loaded) loaded.value = String(Date.now());

  var digits = function (v) { return String(v || "").replace(/\D/g, ""); };

  var record = $("ca-record"), fields = $("ca-fields"), current = null;
  var esc = function (t) { var n = document.createElement("span"); n.textContent = t; return n.innerHTML; };

  /* locked = the record shows as a read-only confirm list (wraps on phones); unlocked = editable inputs.
     After Edit, authority and insurance stay read-only: they come from the FMCSA record, not from the carrier. */
  function renderRecord(rows) {
    record.innerHTML = rows.map(function (r) {
      return '<div class="record__row' + (r[2] ? " record__row--full" : "") + '"><dt>' + esc(r[0]) + "</dt><dd>" + esc(r[1] || "None listed") + "</dd></div>";
    }).join("");
    record.hidden = !rows.length;
  }
  function setLocked(locked) {
    block.classList.toggle("is-locked", locked);
    editBtn.hidden = !locked;
    fields.hidden = locked;
    if (locked && current) {
      renderRecord([["Legal name", current.legal, true], ["Doing business as (DBA)", current.dba, true], ["MC number", current.mc ? "MC " + current.mc : ""],
        ["USDOT number", current.dot], ["Business address", current.address, true], ["Company phone", current.phone],
        ["Authority status", current.authority], ["Insurance on file", current.insurance, true]]);
    } else if (current) {
      renderRecord([["Authority status", current.authority], ["Insurance on file", current.insurance, true]]);
    } else {
      renderRecord([]);
    }
  }

  function fill(rec) {
    $("ca-company").value = rec.legal; $("ca-dba").value = rec.dba; $("ca-mc").value = rec.mc; $("ca-dot").value = rec.dot;
    $("ca-address").value = rec.address; $("ca-company-phone").value = rec.phone;
    $("ca-authority").value = rec.authority; $("ca-insurance").value = rec.insurance;
  }


  function doLookup() {
    var num = digits(lookup.value);
    clearErrors();
    if (!num) {
      msg.className = "lookup__msg is-error";
      msg.textContent = "Type your MC or USDOT number first.";
      lookup.setAttribute("aria-invalid", "true");
      lookup.focus();
      return;
    }
    lookup.removeAttribute("aria-invalid");
    msg.className = "lookup__msg";
    msg.textContent = "Looking up " + num + "...";
    lookupBtn.disabled = true;
    /* test mode: a short pause stands in for the backend round trip */
    window.setTimeout(function () {
      lookupBtn.disabled = false;
      var rec = SAMPLE_CARRIERS.filter(function (c) { return c.mc === num || c.dot === num; })[0];
      block.hidden = false;
      $("ca-manual-btn").parentNode.hidden = true;
      if (rec) {
        current = rec;
        fill(rec);
        setLocked(true);
        source.value = "fmcsa-sample";
        title.textContent = "Is this your company?";
        note.textContent = "From the FMCSA record (sample data in test mode). If anything is wrong, choose Edit." +
          (/^Inactive|^None/.test(rec.authority) || /^None/.test(rec.insurance)
            ? " Your record shows inactive authority or no insurance on file. You can still sign up; our carrier team will help you sort it out." : "");
        msg.className = "lookup__msg is-found";
        msg.textContent = "Found " + rec.legal.replace(/\.$/, "") + ". Check the details below.";
      } else {
        startManual(num);
        msg.className = "lookup__msg is-error";
        msg.textContent = "We couldn't find that number. Enter your details below.";
      }
    }, 450);
  }

  function startManual(num) {
    block.hidden = false;
    $("ca-manual-btn").parentNode.hidden = true;
    companyIds.forEach(function (id) { $(id).value = ""; });
    $("ca-authority").value = ""; $("ca-insurance").value = "";
    if (num) { if (num.length >= 8) $("ca-dot").value = num; else $("ca-mc").value = num; }
    current = null;
    setLocked(false);
    source.value = "manual";
    title.textContent = "Enter your company details";
    note.textContent = "We'll check your authority and insurance with FMCSA after you sign up.";
  }

  lookupBtn.addEventListener("click", doLookup);
  lookup.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); doLookup(); } });
  $("ca-manual-btn").addEventListener("click", function () {
    clearErrors();
    msg.className = "lookup__msg"; msg.textContent = "Enter your company details below.";
    startManual(digits(lookup.value));
    $("ca-company").focus();
  });
  editBtn.addEventListener("click", function () {
    setLocked(false);
    note.textContent = "You're editing the record. Our carrier team will compare your changes with FMCSA.";
    $("ca-company").focus();
  });

  /* password rules: 10+ characters and 3 of 4 character types (the portal's sign-up rule) */
  var pw = $("ca-password");
  function pwState(v) {
    var types = [/[A-Z]/, /[a-z]/, /[0-9]/, /[^A-Za-z0-9]/].filter(function (r) { return r.test(v); }).length;
    return { len: v.length >= 10, types: types >= 3 };
  }
  function paintRules() {
    var st = pwState(pw.value);
    document.querySelectorAll("#ca-pw-rules li").forEach(function (li) {
      var ok = st[li.dataset.rule];
      li.classList.toggle("is-met", ok);
      li.querySelector(".pw-rules__state").textContent = ok ? "Done" : "Not yet";
    });
    return st.len && st.types;
  }
  pw.addEventListener("input", paintRules);
  $("ca-pw-toggle").addEventListener("click", function () {
    var show = pw.type === "password";
    pw.type = show ? "text" : "password";
    this.textContent = show ? "Hide" : "Show";
    this.setAttribute("aria-pressed", String(show));
  });

  /* validation */
  function setErr(id, errId, text) {
    var el = $(id), err = $(errId);
    err.textContent = text;
    if (el.matches("input")) el.setAttribute("aria-invalid", "true"); else el.classList.add("is-invalid");
    return { id: id, text: text };
  }
  function clearErrors() {
    form.querySelectorAll(".field__err").forEach(function (p) { p.textContent = ""; });
    form.querySelectorAll("[aria-invalid]").forEach(function (el) { if (el !== lookup) el.removeAttribute("aria-invalid"); });
    form.querySelectorAll(".is-invalid").forEach(function (el) { el.classList.remove("is-invalid"); });
    summary.hidden = true; summary.textContent = "";
  }
  function validate() {
    var errs = [];
    if (block.hidden) {
      errs.push({ id: "ca-lookup", text: "Look up your MC or USDOT number, or enter your details yourself." });
      msg.className = "lookup__msg is-error";
      msg.textContent = "Look up your number first, or enter your details yourself.";
    } else {
      if (!$("ca-company").value.trim()) errs.push(setErr("ca-company", "ca-company-err", "Enter your company's legal name."));
      if (!digits($("ca-mc").value) && !digits($("ca-dot").value)) errs.push(setErr("ca-mc", "ca-mc-err", "Enter an MC number or a USDOT number."));
      if (!$("ca-address").value.trim()) errs.push(setErr("ca-address", "ca-address-err", "Enter your business address."));
    }
    if (!$("ca-name").value.trim()) errs.push(setErr("ca-name", "ca-name-err", "Enter a contact name."));
    if (digits($("ca-phone").value).length < 10) errs.push(setErr("ca-phone", "ca-phone-err", "Enter a 10-digit phone number."));
    var email = $("ca-email").value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errs.push(setErr("ca-email", "ca-email-err", email ? "Enter an email address like name@company.com." : "Enter your email address."));
    if (!form.querySelector('input[name="equipment"]:checked')) errs.push(setErr("ca-equip", "ca-equip-err", "Choose at least one type of equipment."));
    if (!paintRules()) errs.push(setErr("ca-password", "ca-password-err", "Your password needs at least 10 characters and 3 of the 4 character types."));
    return errs;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (lookupBtn.disabled) return;   /* a lookup is still running */
    clearErrors();
    var errs = validate();
    if (errs.length) {
      summary.innerHTML = "";
      var h = document.createElement("p");
      h.textContent = errs.length === 1 ? "Please fix 1 thing before you continue:" : "Please fix " + errs.length + " things before you continue:";
      var ul = document.createElement("ul");
      errs.forEach(function (er) {
        var li = document.createElement("li"), a = document.createElement("a");
        a.href = "#" + er.id; a.textContent = er.text;
        a.addEventListener("click", function (ev) {
          ev.preventDefault();
          var t = $(er.id); var f = t.matches("input") ? t : t.querySelector("input");
          t.scrollIntoView({ block: "center" }); if (f) f.focus();
        });
        li.appendChild(a); ul.appendChild(li);
      });
      summary.appendChild(h); summary.appendChild(ul);
      summary.hidden = false;
      summary.focus();
      return;
    }
    /* TEST MODE: nothing is sent. Keep the few details the status page shows (this browser tab only), then open it.
       Real version: POST the form to the backend, which creates the account and returns the sign-up id. */
    var equipment = Array.prototype.map.call(form.querySelectorAll('input[name="equipment"]:checked'), function (c) { return c.value; });
    try {
      sessionStorage.setItem("ott-carrier-signup", JSON.stringify({
        id: SAMPLE_ID, company: $("ca-company").value.trim(), mc: digits($("ca-mc").value), dot: digits($("ca-dot").value),
        contactName: $("ca-name").value.trim(), email: $("ca-email").value.trim(), equipment: equipment,
        source: source.value, sentAt: new Date().toISOString()
      }));
    } catch (err) { /* private mode: the status page falls back to its sample */ }
    window.location.href = "/ott-website-preview/carrier-status.html?id=" + encodeURIComponent(SAMPLE_ID);
  });
})();
