/* Carrier sign-up status page (/carrier-status?id=...), TEST MODE.
 * Shows the sign-up just made in this tab (saved by js/carrier-signup.js in sessionStorage); opened on its own
 * (a bookmark), it shows the sample carrier. Upload buttons are inert: they only announce that test mode is on.
 * Real version: GET /api/carrier-signups/{id} from the portal backend (signed-in carrier only) for the company,
 * the step dates, and the documents still needed; uploads POST to the backend's document store.
 */
(function () {
  "use strict";
  var params = new URLSearchParams(window.location.search);
  var data = null;
  try { data = JSON.parse(sessionStorage.getItem("ott-carrier-signup") || "null"); } catch (e) { data = null; }
  var sample = { id: "OTC-2611-0417", company: "Sample Carrier LLC", mc: "9000101", dot: "99000101", email: "dana@example.com" };
  var d = data && data.company ? data : sample;
  var id = params.get("id") || d.id || sample.id;

  var fmt = function (iso) {
    var dt = iso ? new Date(iso) : new Date();
    if (isNaN(dt)) dt = new Date();
    return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };
  var set = function (key, val) {
    document.querySelectorAll('[data-cs="' + key + '"]').forEach(function (el) { el.textContent = val; });
  };
  set("company", d.company);
  set("number", d.mc ? "MC " + d.mc : (d.dot ? "USDOT " + d.dot : "number to be confirmed"));
  set("id", id);
  set("email", d.email || sample.email);
  set("sent", fmt(d.sentAt));
  set("checked", fmt(d.sentAt));

  var msg = document.getElementById("cs-doc-msg");
  document.querySelectorAll(".docs__btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      msg.textContent = "Test mode: uploading your " + btn.dataset.doc + " is turned off here. Nothing was sent.";
    });
  });
})();
